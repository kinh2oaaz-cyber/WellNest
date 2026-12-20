"""SQLAlchemy database engine and session management."""

from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, Date, Boolean, Index, func
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
from urllib.parse import quote

from app.core.config import settings

Base = declarative_base()


class User(Base):
    """User model for authentication."""
    __tablename__ = "user"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    is_superuser = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        Index("ix_user_email", "email", unique=True),
    )


class Session(Base):
    """Session model for tracking user sessions."""
    __tablename__ = "session"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    session_key = Column(String, unique=True, index=True, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        Index("ix_session_user_id", "user_id"),
        Index("ix_session_session_key", "session_key"),
    )


class MoodEntry(Base):
    """Mood entry model for tracking user moods."""
    __tablename__ = "mood_entry"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    mood_level = Column(Integer, nullable=False)  # 1-5 scale
    mood_label = Column(String, nullable=False)   # Very Happy, Happy, Neutral, Sad, Very Sad
    note = Column(String, nullable=True)          # Optional personal note
    entry_date = Column(DateTime, nullable=False, index=True)  # Date of the entry
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index("ix_mood_entry_user_id", "user_id"),
        Index("ix_mood_entry_date", "entry_date"),
        # Unique constraint to prevent duplicate daily entries per user
        Index("ix_mood_entry_user_date", "user_id", entry_date, unique=True),
    )


class Habit(Base):
    """Habit definition model for tracking user habits."""
    __tablename__ = "habit"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    category = Column(String, nullable=False)  # Hydration, Sleep, Physical Activity, Mindfulness, Personal
    target_value = Column(Integer, nullable=True)  # Personal target (e.g., 8 glasses, 30 minutes)
    target_unit = Column(String, nullable=True)  # glasses, minutes, sessions, etc.
    frequency = Column(String, nullable=False, default="daily")  # daily, weekly, etc.
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index("ix_habit_user_id", "user_id"),
        Index("ix_habit_is_active", "is_active"),
    )


class HabitLog(Base):
    """Habit daily progress log model."""
    __tablename__ = "habit_log"

    id = Column(Integer, primary_key=True, index=True)
    habit_id = Column(Integer, nullable=False, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    logged_date = Column(DateTime, nullable=False, index=True)  # Date of the log
    completed = Column(Boolean, default=False)
    value = Column(Integer, nullable=True)  # Numeric value (e.g., glasses consumed, minutes)
    unit = Column(String, nullable=True)  # Unit for the value
    notes = Column(String, nullable=True)  # Optional notes
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index("ix_habit_log_user_id", "user_id"),
        Index("ix_habit_log_habit_id", "habit_id"),
        Index("ix_habit_log_date", "logged_date"),
        # Unique constraint to prevent duplicate daily logs per habit per user
        Index("ix_habit_log_user_habit_date", "user_id", "habit_id", "logged_date", unique=True),
    )


class Article(Base):
    """Public health education article for the Health Library."""
    __tablename__ = "article"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, nullable=False)
    excerpt = Column(String, nullable=False)
    content = Column(Text, nullable=False)  # Markdown-ish educational summary
    category = Column(String, nullable=False, index=True)
    source_organization = Column(String, nullable=False)
    source_url = Column(String, nullable=True)
    published_date = Column(Date, nullable=True)
    last_reviewed_date = Column(Date, nullable=True)
    is_featured = Column(Boolean, default=False, nullable=False)
    is_published = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index("ix_article_slug", "slug", unique=True),
        Index("ix_article_category", "category"),
        Index("ix_article_is_published", "is_published"),
    )


class AIConversation(Base):
    """A WellNest AI conversation, owned by one authenticated user."""
    __tablename__ = "ai_conversation"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    title = Column(String, nullable=False, default="New conversation")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index("ix_ai_conversation_user_id", "user_id"),
        Index("ix_ai_conversation_updated_at", "updated_at"),
    )


class AIMessage(Base):
    """A single message in a WellNest AI conversation."""
    __tablename__ = "ai_message"

    id = Column(Integer, primary_key=True, index=True)
    conversation_id = Column(Integer, nullable=False, index=True)
    user_id = Column(Integer, nullable=False, index=True)
    role = Column(String, nullable=False)  # "user" or "assistant"
    content = Column(Text, nullable=False)
    safety_flag = Column(String, nullable=True)  # "emergency" | "crisis" | None
    references_json = Column(Text, nullable=True)  # JSON list of retrieved library articles
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    __table_args__ = (
        Index("ix_ai_message_conversation_id", "conversation_id"),
        Index("ix_ai_message_user_id", "user_id"),
        Index("ix_ai_message_created_at", "created_at"),
    )


# Engine and session setup
def _normalized_database_url() -> str:
    """Return a URL safe for the installed psycopg2 driver.

    - Uses psycopg2 (the installed driver), including for bare
      ``postgresql://`` URLs as Supabase provides.
    - Percent-encodes credential characters that break URL parsing when a
      password is pasted raw (``@ [ ] # ? /`` and spaces). Already-encoded
      values are left untouched.
    - Requires SSL for Supabase hosts when ``sslmode`` is not specified.
    """
    url = settings.DATABASE_URL
    if url.startswith("postgresql://"):
        url = "postgresql+psycopg2://" + url[len("postgresql://"):]
    elif url.startswith("postgresql+psycopg://"):
        url = "postgresql+psycopg2://" + url[len("postgresql+psycopg://"):]

    scheme, sep, rest = url.partition("://")
    if not sep or "@" not in rest:
        return url

    userinfo, _, hostpart = rest.rpartition("@")
    user, _, password = userinfo.partition(":")
    unsafe = "@[]#?/ "
    if any(ch in userinfo for ch in unsafe):
        encode = lambda value: "".join(  # noqa: E731
            quote(ch, safe="") if ch in unsafe else ch for ch in value
        )
        userinfo = f"{encode(user)}:{encode(password)}"

    host = hostpart.split("/")[0]
    if "supabase" in host and "sslmode" not in url:
        separator = "&" if "?" in hostpart else "?"
        hostpart = f"{hostpart}{separator}sslmode=require"

    return f"{scheme}://{userinfo}@{hostpart}"


engine = create_engine(
    _normalized_database_url(),
    pool_size=settings.DB_POOL_SIZE,
    max_overflow=settings.DB_MAX_OVERFLOW,
    pool_recycle=settings.DB_POOL_RECYCLE_SECONDS,
    pool_pre_ping=True,
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    """Dependency that provides a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()