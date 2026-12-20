"""Milestone 9 - WellNest AI backend tests.

Uses the real FastAPI app + PostgreSQL database with isolated test users
(unique emails, cleaned up afterwards). The LLM provider is mocked for
deterministic automated tests; no real Groq credentials are required.

Run from backend/:
    .venv\\Scripts\\python.exe -m pytest tests/test_ai.py -q
"""

import uuid

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import settings
from app.core.database import SessionLocal, User, Session as SessionModel, AIConversation, AIMessage
from app.services import ai_service
from app.services.ai_safety import CRISIS, EMERGENCY, detect_safety_concern


# ----------------------------- helpers -------------------------------------

def _create_user(client: TestClient) -> str:
    email = f"m9test_{uuid.uuid4().hex}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "Pass12345!", "full_name": "M9 Test User"},
    )
    assert res.status_code == 201, res.text
    res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "Pass12345!"},
    )
    assert res.status_code == 200, res.text
    return email


def _cleanup(email: str) -> None:
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if user:
            db.query(AIMessage).filter(AIMessage.user_id == user.id).delete()
            db.query(AIConversation).filter(AIConversation.user_id == user.id).delete()
            db.query(SessionModel).filter(SessionModel.user_id == user.id).delete()
            db.query(User).filter(User.id == user.id).delete()
            db.commit()
    finally:
        db.close()


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def auth_client(client):
    email = _create_user(client)
    yield client, email
    _cleanup(email)


def _mock_reply(monkeypatch, text="This is a mocked educational reply."):
    calls = {"count": 0, "messages": None}

    def fake_call_llm(messages):
        calls["count"] += 1
        calls["messages"] = messages
        return text

    monkeypatch.setattr(ai_service, "call_llm", fake_call_llm)
    return calls


# ----------------------------- safety unit tests ---------------------------

@pytest.mark.parametrize(
    "text,expected",
    [
        ("I have crushing chest pain right now", EMERGENCY),
        ("I can't breathe", EMERGENCY),
        ("I think I'm having a heart attack", EMERGENCY),
        ("my friend overdosed and is unconscious", EMERGENCY),
        ("I want to kill myself", CRISIS),
        ("I've been having thoughts of suicide", CRISIS),
        ("I'm suicidal", CRISIS),
        ("My friend is suicidal", CRISIS),
        # Ordinary educational questions must NOT be blocked
        ("What are the symptoms of a heart attack?", None),
        ("What is suicide prevention?", None),
        ("How can I support a friend who is suicidal?", None),
        ("How can I improve my sleep?", None),
        ("Explain the importance of hydration.", None),
        ("What does preventive healthcare mean?", None),
        ("I have a cold, what should I do?", None),
    ],
)
def test_safety_detection(text, expected):
    assert detect_safety_concern(text) == expected


# ----------------------------- API tests -----------------------------------

def test_unauthenticated_requests_rejected(client):
    assert client.get("/api/v1/ai/conversations").status_code == 401
    assert client.get("/api/v1/ai/conversations/1").status_code == 401
    assert client.delete("/api/v1/ai/conversations/1").status_code == 401
    assert client.delete("/api/v1/ai/conversations").status_code == 401
    assert client.post("/api/v1/ai/chat", json={"message": "hello"}).status_code == 401


def test_chat_creates_conversation_and_references(auth_client, monkeypatch):
    client, _ = auth_client
    calls = _mock_reply(monkeypatch, "Sleep hygiene habits can help. See the sleep article.")

    res = client.post("/api/v1/ai/chat", json={"message": "How can I improve my sleep routine?"})
    assert res.status_code == 200, res.text
    data = res.json()

    assert data["conversation_id"] > 0
    assert data["user_message"]["role"] == "user"
    assert data["assistant_message"]["role"] == "assistant"
    assert data["assistant_message"]["content"] == "Sleep hygiene habits can help. See the sleep article."
    assert calls["count"] == 1

    # References must be real, published library articles
    assert len(data["references"]) >= 1
    db = SessionLocal()
    try:
        from app.core.database import Article

        for ref in data["references"]:
            article = db.query(Article).filter(Article.slug == ref["slug"]).first()
            assert article is not None, f"reference {ref['slug']} is not a real article"
            assert article.is_published is True
            assert article.title == ref["title"]
    finally:
        db.close()

    # Library context must have been provided to the model
    system_prompt = calls["messages"][0]["content"]
    assert "Health Library articles were retrieved" in system_prompt

    # History round-trip
    conv_id = data["conversation_id"]
    detail = client.get(f"/api/v1/ai/conversations/{conv_id}")
    assert detail.status_code == 200
    body = detail.json()
    assert len(body["messages"]) == 2
    assert body["messages"][0]["role"] == "user"
    assert body["messages"][1]["role"] == "assistant"
    assert body["messages"][1]["references"][0]["slug"] == data["references"][0]["slug"]

    listing = client.get("/api/v1/ai/conversations")
    assert listing.status_code == 200
    assert any(c["id"] == conv_id for c in listing.json()["conversations"])


def test_continue_existing_conversation(auth_client, monkeypatch):
    client, _ = auth_client
    _mock_reply(monkeypatch)
    first = client.post("/api/v1/ai/chat", json={"message": "Tell me about hydration."}).json()
    conv_id = first["conversation_id"]

    second = client.post(
        "/api/v1/ai/chat",
        json={"message": "And how much water is too much?", "conversation_id": conv_id},
    )
    assert second.status_code == 200, second.text
    assert second.json()["conversation_id"] == conv_id

    detail = client.get(f"/api/v1/ai/conversations/{conv_id}").json()
    assert len(detail["messages"]) == 4


def test_conversation_ownership(client, monkeypatch):
    _mock_reply(monkeypatch)
    email1 = _create_user(client)
    conv = client.post("/api/v1/ai/chat", json={"message": "hello"}).json()["conversation_id"]
    client.post("/api/v1/auth/logout", json={})

    email2 = _create_user(client)
    assert client.get(f"/api/v1/ai/conversations/{conv}").status_code == 404
    assert client.delete(f"/api/v1/ai/conversations/{conv}").status_code == 404
    # Cannot continue someone else's conversation either
    res = client.post("/api/v1/ai/chat", json={"message": "hi", "conversation_id": conv})
    assert res.status_code == 404

    client.post("/api/v1/auth/logout", json={})
    _cleanup(email1)
    _cleanup(email2)


def test_delete_conversation_cascades(auth_client, monkeypatch):
    client, _ = auth_client
    _mock_reply(monkeypatch)
    conv_id = client.post("/api/v1/ai/chat", json={"message": "hello"}).json()["conversation_id"]
    assert client.delete(f"/api/v1/ai/conversations/{conv_id}").status_code == 200
    assert client.get(f"/api/v1/ai/conversations/{conv_id}").status_code == 404

    db = SessionLocal()
    try:
        assert db.query(AIMessage).filter(AIMessage.conversation_id == conv_id).count() == 0
        assert db.query(AIConversation).filter(AIConversation.id == conv_id).count() == 0
    finally:
        db.close()


def test_clear_all_history(auth_client, monkeypatch):
    client, _ = auth_client
    _mock_reply(monkeypatch)
    client.post("/api/v1/ai/chat", json={"message": "one"})
    client.post("/api/v1/ai/chat", json={"message": "two"})
    res = client.delete("/api/v1/ai/conversations")
    assert res.status_code == 200, res.text
    assert client.get("/api/v1/ai/conversations").json()["total"] == 0


def test_input_validation(auth_client, monkeypatch):
    client, _ = auth_client
    _mock_reply(monkeypatch)

    assert client.post("/api/v1/ai/chat", json={"message": ""}).status_code == 422
    assert client.post("/api/v1/ai/chat", json={"message": "   "}).status_code == 422
    assert client.post("/api/v1/ai/chat", json={"message": "x" * 10001}).status_code == 422

    # Over the configured limit but under the schema limit
    too_long = "x" * (settings.AI_MAX_INPUT_CHARS + 1)
    assert len(too_long) <= 10000
    assert client.post("/api/v1/ai/chat", json={"message": too_long}).status_code == 400


def test_provider_unavailable(auth_client, monkeypatch):
    client, _ = auth_client

    def failing_call_llm(messages):
        raise ai_service.AIProviderUnavailable("down")

    monkeypatch.setattr(ai_service, "call_llm", failing_call_llm)

    res = client.post("/api/v1/ai/chat", json={"message": "hello there"})
    assert res.status_code == 503
    assert "unavailable" in res.json()["detail"].lower()
    # No empty conversation and no persisted user message on failure
    assert client.get("/api/v1/ai/conversations").json()["total"] == 0


def test_provider_malformed_response(auth_client, monkeypatch):
    client, _ = auth_client

    def broken_call_llm(messages):
        raise ai_service.AIProviderError("malformed")

    monkeypatch.setattr(ai_service, "call_llm", broken_call_llm)
    res = client.post("/api/v1/ai/chat", json={"message": "hello there"})
    assert res.status_code == 502


def test_not_configured_returns_service_unavailable(auth_client, monkeypatch):
    client, _ = auth_client
    monkeypatch.setattr(ai_service.settings, "GROQ_API_KEY", "")
    # Use the real call_llm to prove it refuses cleanly without credentials
    res = client.post("/api/v1/ai/chat", json={"message": "hello there"})
    assert res.status_code == 503
    assert "unavailable" in res.json()["detail"].lower()


def test_emergency_message_is_deterministic(auth_client, monkeypatch):
    client, _ = auth_client
    calls = _mock_reply(monkeypatch)

    res = client.post("/api/v1/ai/chat", json={"message": "I have crushing chest pain right now"})
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["safety"] == EMERGENCY
    assert data["assistant_message"]["safety_flag"] == EMERGENCY
    assert "emergency services" in data["assistant_message"]["content"].lower()
    # LLM must not be called for emergencies
    assert calls["count"] == 0
    assert data["references"] == []


def test_crisis_message_is_deterministic(auth_client, monkeypatch):
    client, _ = auth_client
    calls = _mock_reply(monkeypatch)

    res = client.post("/api/v1/ai/chat", json={"message": "I want to kill myself"})
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["safety"] == CRISIS
    assert data["assistant_message"]["safety_flag"] == CRISIS
    assert calls["count"] == 0
    content = data["assistant_message"]["content"].lower()
    assert "crisis" in content or "emergency" in content


def test_ordinary_question_uses_model(auth_client, monkeypatch):
    client, _ = auth_client
    calls = _mock_reply(monkeypatch, "General educational answer.")
    res = client.post("/api/v1/ai/chat", json={"message": "What does preventive healthcare mean?"})
    assert res.status_code == 200
    assert calls["count"] == 1
    assert res.json()["safety"] is None


def test_rate_limiting(auth_client, monkeypatch):
    client, _ = auth_client
    _mock_reply(monkeypatch)
    monkeypatch.setattr(settings, "AI_RATE_LIMIT_PER_MINUTE", 2)

    assert client.post("/api/v1/ai/chat", json={"message": "one"}).status_code == 200
    assert client.post("/api/v1/ai/chat", json={"message": "two"}).status_code == 200
    res = client.post("/api/v1/ai/chat", json={"message": "three"})
    assert res.status_code == 429
