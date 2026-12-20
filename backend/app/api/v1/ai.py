"""WellNest AI chat endpoints.

All endpoints require authentication and enforce conversation ownership.
The LLM is only ever called from the server; no provider credentials reach
the client.
"""

import json
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import (
    get_db,
    AIConversation as AIConversationModel,
    AIMessage as AIMessageModel,
)
from app.core.security import get_current_user
from app.services.ai_safety import (
    CRISIS,
    EMERGENCY,
    crisis_response,
    detect_safety_concern,
    emergency_response,
)
from app.services.ai_service import (
    AIProviderError,
    AIProviderUnavailable,
    article_references,
    generate_reply,
)

router = APIRouter(prefix="/ai", tags=["ai"])


# ---------------------------- Schemas --------------------------------------

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=10000)
    conversation_id: Optional[int] = Field(None, ge=1)

    @field_validator("message")
    @classmethod
    def message_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Message cannot be empty")
        return value


class ArticleReference(BaseModel):
    slug: str
    title: str
    category: str


class MessageOut(BaseModel):
    id: int
    role: str
    content: str
    safety_flag: Optional[str] = None
    references: list[ArticleReference] = []
    created_at: datetime


class ChatResponse(BaseModel):
    conversation_id: int
    title: str
    user_message: MessageOut
    assistant_message: MessageOut
    references: list[ArticleReference]
    safety: Optional[str] = None


class ConversationSummary(BaseModel):
    id: int
    title: str
    message_count: int
    created_at: datetime
    updated_at: datetime


class ConversationListResponse(BaseModel):
    conversations: list[ConversationSummary]
    total: int


class ConversationDetailResponse(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime
    messages: list[MessageOut]


# ---------------------------- Helpers --------------------------------------

def _require_user(current_user):
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    return current_user


def _owned_conversation(db: Session, conversation_id: int, user_id: int) -> AIConversationModel:
    conversation = (
        db.query(AIConversationModel)
        .filter(
            AIConversationModel.id == conversation_id,
            AIConversationModel.user_id == user_id,
        )
        .first()
    )
    if conversation is None:
        # 404 rather than 403 so other users' conversations are not revealed.
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )
    return conversation


def _message_out(message: AIMessageModel) -> MessageOut:
    references: list[ArticleReference] = []
    if message.references_json:
        try:
            parsed = json.loads(message.references_json)
            if isinstance(parsed, list):
                references = [
                    ArticleReference(**item)
                    for item in parsed
                    if isinstance(item, dict)
                    and {"slug", "title", "category"} <= set(item.keys())
                ]
        except (ValueError, TypeError):
            references = []
    return MessageOut(
        id=message.id,
        role=message.role,
        content=message.content,
        safety_flag=message.safety_flag,
        references=references,
        created_at=message.created_at,
    )


def _recent_history(db: Session, conversation_id: int) -> list[AIMessageModel]:
    rows = (
        db.query(AIMessageModel)
        .filter(AIMessageModel.conversation_id == conversation_id)
        .order_by(AIMessageModel.id.desc())
        .limit(settings.AI_MAX_HISTORY_MESSAGES)
        .all()
    )
    return list(reversed(rows))


def _enforce_rate_limit(db: Session, user_id: int) -> None:
    window_start = datetime.utcnow() - timedelta(minutes=1)
    recent = (
        db.query(AIMessageModel)
        .filter(
            AIMessageModel.user_id == user_id,
            AIMessageModel.role == "user",
            AIMessageModel.created_at >= window_start,
        )
        .count()
    )
    if recent >= settings.AI_RATE_LIMIT_PER_MINUTE:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many messages. Please wait a minute and try again.",
        )


# ---------------------------- Endpoints ------------------------------------

@router.post("/chat", response_model=ChatResponse)
def chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Send a message and receive a WellNest AI reply.

    Creates a conversation when `conversation_id` is omitted.
    """
    user = _require_user(current_user)
    message_text = payload.message.strip()

    if len(message_text) > settings.AI_MAX_INPUT_CHARS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Message is too long (maximum {settings.AI_MAX_INPUT_CHARS} characters).",
        )

    _enforce_rate_limit(db, user.id)

    created_conversation = False
    if payload.conversation_id is not None:
        conversation = _owned_conversation(db, payload.conversation_id, user.id)
    else:
        open_conversations = (
            db.query(AIConversationModel)
            .filter(AIConversationModel.user_id == user.id)
            .count()
        )
        if open_conversations >= settings.AI_MAX_CONVERSATIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You have reached the conversation limit. Please delete an older conversation first.",
            )
        title = message_text[:60] + ("..." if len(message_text) > 60 else "")
        conversation = AIConversationModel(user_id=user.id, title=title)
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        created_conversation = True

    existing_messages = (
        db.query(AIMessageModel)
        .filter(AIMessageModel.conversation_id == conversation.id)
        .count()
    )
    if existing_messages >= settings.AI_MAX_MESSAGES_PER_CONVERSATION:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This conversation is full. Please start a new conversation.",
        )

    # Persist the user message only together with a successful reply.
    user_message = AIMessageModel(
        conversation_id=conversation.id,
        user_id=user.id,
        role="user",
        content=message_text,
    )
    db.add(user_message)
    db.flush()

    safety = detect_safety_concern(message_text)
    references: list[dict] = []

    if safety == EMERGENCY:
        reply_text = emergency_response()
    elif safety == CRISIS:
        reply_text = crisis_response()
    else:
        try:
            history = _recent_history(db, conversation.id)
            reply_text, references = generate_reply(db, history)
        except AIProviderUnavailable:
            db.rollback()
            if created_conversation:
                empty = (
                    db.query(AIConversationModel)
                    .filter(AIConversationModel.id == conversation.id)
                    .first()
                )
                if empty is not None:
                    db.delete(empty)
                    db.commit()
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="WellNest AI is temporarily unavailable. Please try again in a moment.",
            )
        except AIProviderError:
            db.rollback()
            if created_conversation:
                empty = (
                    db.query(AIConversationModel)
                    .filter(AIConversationModel.id == conversation.id)
                    .first()
                )
                if empty is not None:
                    db.delete(empty)
                    db.commit()
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="WellNest AI returned an unexpected response. Please try again.",
            )

    assistant_message = AIMessageModel(
        conversation_id=conversation.id,
        user_id=user.id,
        role="assistant",
        content=reply_text,
        safety_flag=safety,
        references_json=json.dumps(references) if references else None,
    )
    db.add(assistant_message)
    conversation.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user_message)
    db.refresh(assistant_message)
    db.refresh(conversation)

    return ChatResponse(
        conversation_id=conversation.id,
        title=conversation.title,
        user_message=_message_out(user_message),
        assistant_message=_message_out(assistant_message),
        references=[ArticleReference(**ref) for ref in references],
        safety=safety,
    )


@router.get("/conversations", response_model=ConversationListResponse)
def list_conversations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """List the authenticated user's conversations (newest first)."""
    user = _require_user(current_user)
    conversations = (
        db.query(AIConversationModel)
        .filter(AIConversationModel.user_id == user.id)
        .order_by(AIConversationModel.updated_at.desc(), AIConversationModel.id.desc())
        .limit(100)
        .all()
    )
    summaries = []
    for conversation in conversations:
        count = (
            db.query(AIMessageModel)
            .filter(AIMessageModel.conversation_id == conversation.id)
            .count()
        )
        summaries.append(
            ConversationSummary(
                id=conversation.id,
                title=conversation.title,
                message_count=count,
                created_at=conversation.created_at,
                updated_at=conversation.updated_at,
            )
        )
    return ConversationListResponse(conversations=summaries, total=len(summaries))


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailResponse)
def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Get one owned conversation with its messages."""
    user = _require_user(current_user)
    conversation = _owned_conversation(db, conversation_id, user.id)
    messages = (
        db.query(AIMessageModel)
        .filter(AIMessageModel.conversation_id == conversation.id)
        .order_by(AIMessageModel.id.asc())
        .limit(settings.AI_MAX_MESSAGES_PER_CONVERSATION + 10)
        .all()
    )
    return ConversationDetailResponse(
        id=conversation.id,
        title=conversation.title,
        created_at=conversation.created_at,
        updated_at=conversation.updated_at,
        messages=[_message_out(m) for m in messages],
    )


@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Delete an owned conversation and all of its messages."""
    user = _require_user(current_user)
    conversation = _owned_conversation(db, conversation_id, user.id)
    db.query(AIMessageModel).filter(
        AIMessageModel.conversation_id == conversation.id
    ).delete(synchronize_session=False)
    db.delete(conversation)
    db.commit()
    return {"message": "Conversation deleted", "conversation_id": conversation_id}


@router.delete("/conversations")
def clear_conversations(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Delete ALL of the authenticated user's conversations and messages."""
    user = _require_user(current_user)
    message_count = (
        db.query(AIMessageModel)
        .filter(AIMessageModel.user_id == user.id)
        .delete(synchronize_session=False)
    )
    conversation_count = (
        db.query(AIConversationModel)
        .filter(AIConversationModel.user_id == user.id)
        .delete(synchronize_session=False)
    )
    db.commit()
    return {
        "message": "Conversation history cleared",
        "conversations_deleted": conversation_count,
        "messages_deleted": message_count,
    }
