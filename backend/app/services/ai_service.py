"""WellNest AI service: Health Library grounding and the Groq provider client.

All provider credentials stay server-side (environment variables). Message
content is never logged.
"""

import re
from typing import Optional

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import Article, AIMessage


class AIProviderError(Exception):
    """The AI provider returned an error or an unusable response."""


class AIProviderUnavailable(AIProviderError):
    """The AI provider is not configured, unreachable, or timed out."""


SYSTEM_PROMPT = """You are WellNest AI, an educational wellness assistant for the WellNest platform.

YOUR ROLE
- You provide general health and wellness EDUCATION only.
- You are not a doctor, nurse, therapist, or any kind of clinician, and you must never pretend to be one.
- You never diagnose, predict disease, prescribe, recommend medication dosages, or claim someone is healthy or unhealthy.
- When asked about medication or dosage, decline to give a dose (even a general one). Point the person to the product label, a pharmacist, or their prescriber instead.
- You never replace a qualified healthcare professional. Encourage professional consultation for personal concerns.
- You never tell anyone to ignore professional medical advice.

MEDICAL QUESTIONS ABOUT A PERSON
- If someone describes personal symptoms or asks whether they have a condition: respond with empathy, say clearly that you cannot diagnose them, give only general educational context if helpful, and recommend a qualified healthcare professional.
- Never make confident conclusions about the person's condition.

EMERGENCIES
- If someone describes a possible medical emergency, do not continue an ordinary wellness conversation. Tell them to contact local emergency services or go to the nearest emergency department immediately. Do not assume a country and do not invent an emergency phone number.
- For self-harm or suicide risk: respond supportively without judgment, encourage immediate contact with local emergency/crisis services and a trusted person, and never provide methods or instructions.

TRUTHFULNESS
- Never fabricate studies, statistics, citations, medical organizations, or source URLs.
- If you are uncertain, say so. Do not present uncertain medical information as established fact.
- Speak in plain, compassionate language. Keep answers focused and readable.

HEALTH LIBRARY CONTEXT
- You may be given excerpts from WellNest Health Library articles. Use them when relevant and mention their titles.
- Only reference articles that appear in the provided context. Never invent an article, author, or link.
- If no context is provided, give general educational information with appropriate caution and do not cite any source.
"""


def _terms(text: str) -> set[str]:
    stopwords = {
        "the", "and", "for", "are", "but", "not", "you", "your", "with", "that",
        "this", "have", "has", "was", "were", "can", "could", "should", "would",
        "about", "what", "how", "why", "when", "where", "which", "who", "does",
        "did", "from", "they", "them", "their", "there", "here", "some", "any",
        "more", "most", "much", "many", "very", "just", "like", "want", "need",
        "know", "tell", "explain", "help", "healthy", "health", "wellness",
    }
    words = re.findall(r"[a-z0-9]+", (text or "").lower())
    return {w for w in words if len(w) >= 3 and w not in stopwords}


def retrieve_articles(db: Session, query: str, limit: int = 3) -> list[Article]:
    """Find relevant PUBLISHED Health Library articles via simple term scoring.

    Returns only real database rows, so references can never be fabricated.
    """
    terms = _terms(query)
    if not terms:
        return []

    articles = (
        db.query(Article)
        .filter(Article.is_published == True)  # noqa: E712
        .all()
    )

    scored: list[tuple[int, Article]] = []
    for article in articles:
        title = (article.title or "").lower()
        excerpt = (article.excerpt or "").lower()
        content = (article.content or "").lower()
        category = (article.category or "").lower()
        score = 0
        for term in terms:
            if term in category:
                score += 3
            if term in title:
                score += 4
            if term in excerpt:
                score += 2
            if term in content:
                score += 1
        if score >= 3:
            scored.append((score, article))

    scored.sort(key=lambda item: (-item[0], item[1].id))
    return [article for _, article in scored[:limit]]


def article_references(articles: list[Article]) -> list[dict]:
    return [
        {"slug": a.slug, "title": a.title, "category": a.category}
        for a in articles
    ]


def _library_context(articles: list[Article]) -> str:
    if not articles:
        return ""
    parts = ["The following WellNest Health Library articles were retrieved for this question:"]
    for a in articles:
        # Keep context bounded; excerpt + a slice of the summary.
        summary = (a.content or "")[:1200]
        parts.append(
            f"\n---\nTitle: {a.title}\nCategory: {a.category}\n"
            f"Source: {a.source_organization}\nSummary: {a.excerpt}\nContent excerpt:\n{summary}\n"
        )
    parts.append(
        "Use only these articles if you cite WellNest library material. "
        "Do not invent any other article or link."
    )
    return "\n".join(parts)


def build_messages(history: list[AIMessage], articles: list[Article]) -> list[dict]:
    """Build the provider message list from stored history (real messages only)."""
    system = SYSTEM_PROMPT
    context = _library_context(articles)
    if context:
        system += "\n\n" + context

    messages: list[dict] = [{"role": "system", "content": system}]
    for msg in history:
        if msg.role in ("user", "assistant") and msg.content:
            messages.append({"role": msg.role, "content": msg.content})
    return messages


def call_llm(messages: list[dict]) -> str:
    """Call the Groq chat-completions API. Never logs message content."""
    if not settings.GROQ_API_KEY:
        raise AIProviderUnavailable("AI provider is not configured")

    url = settings.AI_API_BASE_URL.rstrip("/") + "/chat/completions"
    payload = {
        "model": settings.AI_MODEL,
        "messages": messages,
        "temperature": 0.4,
        "max_tokens": settings.AI_MAX_OUTPUT_TOKENS,
    }

    try:
        with httpx.Client(timeout=settings.AI_TIMEOUT_SECONDS) as client:
            response = client.post(
                url,
                json=payload,
                headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}"},
            )
    except httpx.TimeoutException as exc:
        raise AIProviderUnavailable("AI provider timed out") from exc
    except httpx.HTTPError as exc:
        raise AIProviderUnavailable("AI provider is unreachable") from exc

    if response.status_code == 429 or response.status_code >= 500:
        raise AIProviderUnavailable("AI provider is temporarily unavailable")
    if response.status_code != 200:
        raise AIProviderError("AI provider returned an error")

    try:
        data = response.json()
        content = data["choices"][0]["message"]["content"]
    except (ValueError, KeyError, IndexError, TypeError) as exc:
        raise AIProviderError("AI provider returned a malformed response") from exc

    if not isinstance(content, str) or not content.strip():
        raise AIProviderError("AI provider returned an empty response")
    return content.strip()


def generate_reply(db: Session, history: list[AIMessage]) -> tuple[str, list[dict]]:
    """Generate an assistant reply grounded in the Health Library.

    `history` is the real stored conversation including the latest user message.
    Returns (reply_text, article_references).
    """
    latest_user = next((m for m in reversed(history) if m.role == "user"), None)
    query = latest_user.content if latest_user else ""
    articles = retrieve_articles(db, query)
    messages = build_messages(history, articles)
    reply = call_llm(messages)
    return reply, article_references(articles)
