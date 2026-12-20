"""Milestone 11 - Security regression tests.

Covers cookie flags, session revocation, cross-user isolation, protected
endpoint coverage, registration validation, auth rate limiting, CORS,
security headers and production secret enforcement.

Uses isolated test users in the real database, cleaned up afterwards.
"""

import uuid
from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import DEFAULT_SECRET_KEY, WellNestSettings, settings
from app.core.database import SessionLocal, User, Session as SessionModel, MoodEntry, Habit, HabitLog


# ----------------------------- helpers -------------------------------------

def _create_user(client: TestClient, password: str = "Pass12345!") -> str:
    email = f"m11test_{uuid.uuid4().hex}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": "M11 Test"},
    )
    assert res.status_code == 201, res.text
    return email


def _login(client: TestClient, email: str, password: str = "Pass12345!"):
    return client.post("/api/v1/auth/login", json={"email": email, "password": password})


def _cleanup(email: str) -> None:
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if user:
            habit_ids = [h.id for h in db.query(Habit).filter(Habit.user_id == user.id).all()]
            if habit_ids:
                db.query(HabitLog).filter(HabitLog.habit_id.in_(habit_ids)).delete(synchronize_session=False)
            db.query(HabitLog).filter(HabitLog.user_id == user.id).delete(synchronize_session=False)
            db.query(Habit).filter(Habit.user_id == user.id).delete(synchronize_session=False)
            db.query(MoodEntry).filter(MoodEntry.user_id == user.id).delete(synchronize_session=False)
            from app.core.database import AIConversation, AIMessage

            db.query(AIMessage).filter(AIMessage.user_id == user.id).delete(synchronize_session=False)
            db.query(AIConversation).filter(AIConversation.user_id == user.id).delete(synchronize_session=False)
            db.query(SessionModel).filter(SessionModel.user_id == user.id).delete(synchronize_session=False)
            db.query(User).filter(User.id == user.id).delete(synchronize_session=False)
            db.commit()
    finally:
        db.close()


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def auth_client(client):
    email = _create_user(client)
    _login(client, email)
    yield client, email
    _cleanup(email)


# ----------------------------- cookies / sessions -------------------------

def test_auth_cookie_flags(client):
    email = _create_user(client)
    try:
        res = _login(client, email)
        assert res.status_code == 200
        set_cookie = res.headers.get("set-cookie", "")
        assert "access_token=" in set_cookie
        assert "HttpOnly" in set_cookie
        assert "SameSite=lax" in set_cookie or "samesite=lax" in set_cookie.lower()
        assert "Path=/" in set_cookie
        # Secure is only set in production (dev runs over HTTP)
        assert settings.APP_ENV == "development"
        assert "Secure" not in set_cookie

        # The token must never appear in the JSON body.
        body = res.text
        token = set_cookie.split("access_token=", 1)[1].split(";", 1)[0]
        assert token not in body
        assert "password" not in body.lower()
    finally:
        _cleanup(email)


def test_session_revoked_on_logout(client):
    email = _create_user(client)
    try:
        _login(client, email)
        assert client.get("/api/v1/dashboard/").status_code == 200
        assert client.post("/api/v1/auth/logout", json={}).status_code == 200
        assert client.get("/api/v1/dashboard/").status_code == 401
        assert client.get("/api/v1/moods/").status_code == 401
        assert client.get("/api/v1/ai/conversations").status_code == 401
        assert client.get("/api/v1/analytics/summary?range=7d").status_code == 401
    finally:
        _cleanup(email)


def test_login_revokes_previous_sessions(client):
    email = _create_user(client)
    try:
        _login(client, email)
        _login(client, email)
        _login(client, email)
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.email == email).first()
            assert db.query(SessionModel).filter(SessionModel.user_id == user.id).count() == 1
        finally:
            db.close()
    finally:
        _cleanup(email)


def test_password_is_hashed(client):
    email = _create_user(client, password="Pass12345!")
    try:
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.email == email).first()
            assert user.hashed_password != "Pass12345!"
            assert user.hashed_password.startswith("$2")  # bcrypt
        finally:
            db.close()
    finally:
        _cleanup(email)


# ----------------------------- protected endpoints ------------------------

def test_all_protected_endpoints_require_auth(client):
    checks = [
        ("GET", "/api/v1/dashboard/", None),
        ("GET", "/api/v1/moods/", None),
        ("GET", "/api/v1/habits/", None),
        ("GET", "/api/v1/habits/logs", None),
        ("GET", "/api/v1/analytics/summary?range=30d", None),
        ("GET", "/api/v1/analytics/activity?range=30d", None),
        ("GET", "/api/v1/ai/conversations", None),
        ("POST", "/api/v1/ai/chat", {"message": "hello"}),
    ]
    for method, path, body in checks:
        res = client.request(method, path, json=body)
        assert res.status_code == 401, f"{method} {path} returned {res.status_code}"

    # Public educational content stays public.
    assert client.get("/api/v1/articles").status_code == 200
    assert client.get("/api/v1/health").status_code == 200


# ----------------------------- isolation ----------------------------------

def test_cross_user_isolation_mood_and_habit(client):
    email_a = _create_user(client)
    _login(client, email_a)
    mood = client.post("/api/v1/moods/", json={"mood_level": 4, "entry_date": datetime.utcnow().date().isoformat()}).json()
    habit = client.post("/api/v1/habits/", json={"name": "Private", "category": "Personal", "frequency": "daily"}).json()
    log = client.post(f"/api/v1/habits/{habit['id']}/logs", json={"logged_date": datetime.utcnow().date().isoformat(), "completed": True}).json()
    client.post("/api/v1/auth/logout", json={})

    email_b = _create_user(client)
    try:
        _login(client, email_b)
        assert client.get(f"/api/v1/moods/{mood['id']}").status_code == 404
        assert client.delete(f"/api/v1/moods/{mood['id']}").status_code == 404
        assert client.get(f"/api/v1/habits/{habit['id']}").status_code == 404
        assert client.put(f"/api/v1/habits/{habit['id']}", json={"name": "Hacked"}).status_code == 404
        assert client.delete(f"/api/v1/habits/{habit['id']}").status_code == 404
        assert client.get(f"/api/v1/habits/{habit['id']}/logs").status_code == 404
        assert client.get(f"/api/v1/ai/conversations/{log['id']}").status_code == 404
        # Their own lists are empty.
        assert client.get("/api/v1/moods/").json()["total"] == 0
        assert client.get("/api/v1/habits/").json()["total"] == 0
    finally:
        _cleanup(email_b)
        _cleanup(email_a)


# ----------------------------- registration validation -------------------

@pytest.mark.parametrize(
    "payload",
    [
        {"email": "not-an-email", "password": "Pass12345!", "full_name": "Valid Name"},
        {"email": "a@b", "password": "Pass12345!", "full_name": "Valid Name"},
        {"email": "valid@example.com", "password": "short", "full_name": "Valid Name"},
        {"email": "valid@example.com", "password": "x" * 80, "full_name": "Valid Name"},
        {"email": "valid@example.com", "password": "Pass12345!", "full_name": "   "},
        {"email": "x" * 250 + "@example.com", "password": "Pass12345!", "full_name": "Valid Name"},
    ],
)
def test_registration_validation(client, payload):
    res = client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 400, res.text


# ----------------------------- rate limiting ------------------------------

def test_auth_rate_limiting(client, monkeypatch):
    # The registration call already counts as one attempt for this IP+email.
    monkeypatch.setattr(settings, "AUTH_RATE_LIMIT_PER_MINUTE", 3)
    email = _create_user(client)
    try:
        statuses = [_login(client, email, "wrong-password").status_code for _ in range(4)]
        assert statuses == [401, 401, 429, 429], statuses
        # Even correct credentials are refused while limited.
        assert _login(client, email).status_code == 429
    finally:
        _cleanup(email)


# ----------------------------- CORS / headers ----------------------------

def test_cors_restricts_origins(client):
    allowed = settings.ALLOWED_ORIGINS.split(",")[0].strip()
    res = client.get("/api/v1/health", headers={"Origin": allowed})
    assert res.headers.get("access-control-allow-origin") == allowed

    res = client.get("/api/v1/health", headers={"Origin": "https://evil.example"})
    assert res.headers.get("access-control-allow-origin") is None


def test_security_headers_present(client):
    res = client.get("/api/v1/health")
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "no-referrer"
    assert "frame-ancestors 'none'" in res.headers.get("content-security-policy", "")


def test_production_requires_secure_secret():
    with pytest.raises(Exception):
        WellNestSettings(APP_ENV="production", SECRET_KEY=DEFAULT_SECRET_KEY)
    # A real secret is accepted.
    s = WellNestSettings(APP_ENV="production", SECRET_KEY="a-strong-random-value-for-tests")
    assert s.APP_ENV == "production"
