"""Milestone 10 - Progress Analytics backend tests.

Uses the real FastAPI app and PostgreSQL database with isolated test users
(unique emails, cleaned up afterwards). No development data is reset.
"""

import uuid
from datetime import datetime, time, timedelta

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import (
    SessionLocal,
    User,
    Session as SessionModel,
    Habit,
    HabitLog,
    MoodEntry,
)


# ----------------------------- helpers -------------------------------------

def _today():
    return datetime.utcnow().date()


def _d(offset_days: int) -> str:
    return (_today() + timedelta(days=offset_days)).isoformat()


def _create_user(client: TestClient, label: str = "M10") -> str:
    email = f"m10test_{uuid.uuid4().hex}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "Pass12345!", "full_name": label},
    )
    assert res.status_code == 201, res.text
    res = client.post("/api/v1/auth/login", json={"email": email, "password": "Pass12345!"})
    assert res.status_code == 200, res.text
    return email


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
    yield client, email
    _cleanup(email)


def _mood(client, level, date_str, note=None):
    res = client.post("/api/v1/moods/", json={"mood_level": level, "note": note, "entry_date": date_str})
    assert res.status_code in (200, 201), res.text
    return res.json()


def _habit(client, name, frequency="daily"):
    res = client.post(
        "/api/v1/habits/",
        json={"name": name, "category": "Personal", "frequency": frequency, "is_active": True},
    )
    assert res.status_code == 201, res.text
    return res.json()


def _log(client, habit_id, date_str, completed=True):
    res = client.post(
        f"/api/v1/habits/{habit_id}/logs",
        json={"logged_date": date_str, "completed": completed},
    )
    assert res.status_code in (200, 201), res.text
    return res.json()


def _backdate_habit(habit_id: int, days_ago: int):
    db = SessionLocal()
    try:
        habit = db.query(Habit).filter(Habit.id == habit_id).first()
        habit.created_at = datetime.combine(_today() - timedelta(days=days_ago), time.min)
        db.commit()
    finally:
        db.close()


# ----------------------------- auth / validation ---------------------------

def test_requires_authentication(client):
    assert client.get("/api/v1/analytics/summary?range=30d").status_code == 401
    assert client.get("/api/v1/analytics/activity?range=30d").status_code == 401


def test_invalid_range_rejected(auth_client):
    client, _ = auth_client
    assert client.get("/api/v1/analytics/summary?range=banana").status_code == 422
    assert client.get("/api/v1/analytics/activity?range=banana").status_code == 422
    assert client.get("/api/v1/analytics/activity?range=7d&page=0").status_code == 422
    assert client.get("/api/v1/analytics/activity?range=7d&page_size=999").status_code == 422


# ----------------------------- empty datasets ------------------------------

def test_empty_dataset(auth_client):
    client, _ = auth_client
    res = client.get("/api/v1/analytics/summary?range=30d")
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["overview"] == {
        "mood_entries": 0,
        "days_with_mood": 0,
        "active_habits": 0,
        "habit_completion_rate_percent": None,
    }
    assert data["moods"]["average_mood"] is None
    assert data["moods"]["total_entries"] == 0
    assert [d["count"] for d in data["moods"]["distribution"]] == [0, 0, 0, 0, 0]
    assert data["habits"]["habits"] == []
    assert data["habits"]["completion_rate_percent"] is None

    act = client.get("/api/v1/analytics/activity?range=30d").json()
    assert act["total"] == 0 and act["items"] == [] and act["total_pages"] == 0


# ----------------------------- mood calculations ---------------------------

def test_mood_calculations_and_date_filtering(auth_client):
    client, _ = auth_client
    _mood(client, 5, _d(0))
    _mood(client, 3, _d(-2))
    _mood(client, 4, _d(-5))
    _mood(client, 1, _d(-40))  # outside 30d, inside "all"

    # 30d window
    data = client.get("/api/v1/analytics/summary?range=30d").json()
    moods = data["moods"]
    assert moods["total_entries"] == 3
    assert moods["days_with_entries"] == 3
    assert moods["average_mood"] == 4.0  # (5+3+4)/3
    dist = {d["level"]: d["count"] for d in moods["distribution"]}
    assert dist == {5: 1, 4: 1, 3: 1, 2: 0, 1: 0}

    # 7d window includes only today, -2, -5
    data7 = client.get("/api/v1/analytics/summary?range=7d").json()
    assert data7["moods"]["total_entries"] == 3
    assert data7["moods"]["average_mood"] == 4.0

    # all time includes the -40 entry
    data_all = client.get("/api/v1/analytics/summary?range=all").json()
    assert data_all["moods"]["total_entries"] == 4
    assert data_all["moods"]["average_mood"] == 3.25  # (5+3+4+1)/4
    assert data_all["range"]["start_date"] == _d(-40)


def test_mood_boundary_dates(auth_client):
    client, _ = auth_client
    _mood(client, 5, _d(-29))  # first day of 30d window -> included
    _mood(client, 2, _d(-30))  # one day before -> excluded

    data = client.get("/api/v1/analytics/summary?range=30d").json()
    assert data["moods"]["total_entries"] == 1
    assert data["range"]["start_date"] == _d(-29)
    assert data["range"]["end_date"] == _d(0)


def test_mood_timestamp_normalizes_to_same_day(auth_client):
    client, _ = auth_client
    # Same intended date with a time component must count once (upsert) and on that date.
    _mood(client, 4, _d(0) + "T08:15:00")
    _mood(client, 5, _d(0) + "T21:45:00")

    data = client.get("/api/v1/analytics/summary?range=7d").json()
    assert data["moods"]["total_entries"] == 1
    assert data["moods"]["average_mood"] == 5.0
    assert data["moods"]["days_with_entries"] == 1


def test_mood_trend_granularity(auth_client):
    client, _ = auth_client
    _mood(client, 4, _d(0))
    _mood(client, 2, _d(-1))

    daily = client.get("/api/v1/analytics/summary?range=7d").json()["moods"]["trend"]
    assert len(daily) == 7
    assert daily[-1]["entries"] == 1 and daily[-1]["average_mood"] == 4.0
    assert daily[-2]["average_mood"] == 2.0
    assert daily[0]["entries"] == 0 and daily[0]["average_mood"] is None

    weekly = client.get("/api/v1/analytics/summary?range=90d").json()["moods"]["trend"]
    assert all("bucket_start" in p for p in weekly)
    # Weeks start on Monday
    for p in weekly:
        assert datetime.fromisoformat(p["bucket_start"]).weekday() == 0


# ----------------------------- habit calculations -------------------------

def test_habit_completion_daily_and_weekly(auth_client):
    client, _ = auth_client
    daily = _habit(client, "Daily Habit", "daily")
    weekly = _habit(client, "Weekly Habit", "weekly")
    _backdate_habit(daily["id"], 9)
    _backdate_habit(weekly["id"], 9)

    # Daily: two completed days inside the habit period, one not completed,
    # one completed day before the habit existed (must be excluded).
    _log(client, daily["id"], _d(0), True)
    _log(client, daily["id"], _d(-2), True)
    _log(client, daily["id"], _d(-3), False)
    _log(client, daily["id"], _d(-20), True)

    # Weekly: today and yesterday are the same 7-day bucket; -8 is a new bucket.
    _log(client, weekly["id"], _d(0), True)
    _log(client, weekly["id"], _d(-1), True)
    _log(client, weekly["id"], _d(-8), True)

    data = client.get("/api/v1/analytics/summary?range=30d").json()
    habits = {h["name"]: h for h in data["habits"]["habits"]}

    # Daily habit: 10 days of opportunities (today-9 .. today)
    assert habits["Daily Habit"]["expected"] == 10
    assert habits["Daily Habit"]["completed"] == 2

    # Weekly habit: ceil(10/7) = 2 opportunities, 2 satisfied buckets
    assert habits["Weekly Habit"]["expected"] == 2
    assert habits["Weekly Habit"]["completed"] == 2

    # Overall: 4 completed / 12 expected
    assert data["habits"]["completed"] == 4
    assert data["habits"]["expected"] == 12
    assert data["habits"]["completion_rate_percent"] == 33.3
    assert data["overview"]["habit_completion_rate_percent"] == 33.3


def test_habit_duplicate_log_counts_once(auth_client):
    client, _ = auth_client
    habit = _habit(client, "Dup Habit", "daily")
    _backdate_habit(habit["id"], 6)
    _log(client, habit["id"], _d(0), True)
    _log(client, habit["id"], _d(0) + "T20:00:00", True)  # same tracking day upsert

    data = client.get("/api/v1/analytics/summary?range=7d").json()
    h = data["habits"]["habits"][0]
    assert h["completed"] == 1
    assert h["expected"] == 7


def test_habit_activity_and_weekday(auth_client):
    client, _ = auth_client
    habit = _habit(client, "Weekday Habit", "daily")
    _backdate_habit(habit["id"], 6)
    _log(client, habit["id"], _d(0), True)
    _log(client, habit["id"], _d(-1), True)

    data = client.get("/api/v1/analytics/summary?range=7d").json()
    today = _today()
    by_day = {a["bucket_start"]: a["completed"] for a in data["habits"]["activity"]}
    assert by_day[today.isoformat()] == 1
    assert by_day[(today - timedelta(days=1)).isoformat()] == 1
    weekday = {w["weekday"]: w["completed"] for w in data["habits"]["by_weekday"]}
    assert weekday[today.weekday()] == 1
    assert data["habits"]["most_active_weekday"] is not None


# ----------------------------- isolation ----------------------------------

def test_user_data_isolation(client):
    email_a = _create_user(client, "Isolation A")
    _mood(client, 5, _d(0))
    habit = _habit(client, "Private Habit")
    _log(client, habit["id"], _d(0))
    client.post("/api/v1/auth/logout", json={})

    email_b = _create_user(client, "Isolation B")
    data = client.get("/api/v1/analytics/summary?range=30d").json()
    assert data["overview"]["mood_entries"] == 0
    assert data["overview"]["active_habits"] == 0
    assert data["habits"]["habits"] == []
    act = client.get("/api/v1/analytics/activity?range=30d").json()
    assert act["total"] == 0

    client.post("/api/v1/auth/logout", json={})
    _cleanup(email_a)
    _cleanup(email_b)


# ----------------------------- activity history ---------------------------

def test_activity_history_and_pagination(auth_client):
    client, _ = auth_client
    habit = _habit(client, "Activity Habit")
    for i in range(8):
        _mood(client, 3, _d(-i))
    for i in range(4):
        _log(client, habit["id"], _d(-i))

    full = client.get("/api/v1/analytics/activity?range=30d&page=1&page_size=20").json()
    assert full["total"] == 12
    assert len(full["items"]) == 12
    kinds = {i["kind"] for i in full["items"]}
    assert kinds == {"mood", "habit"}
    # Newest first
    dates = [i["date"] for i in full["items"]]
    assert dates == sorted(dates, reverse=True)

    page1 = client.get("/api/v1/analytics/activity?range=30d&page=1&page_size=5").json()
    page3 = client.get("/api/v1/analytics/activity?range=30d&page=3&page_size=5").json()
    assert page1["total_pages"] == 3
    assert len(page1["items"]) == 5
    assert len(page3["items"]) == 2
    ids1 = {(i["kind"], i["id"]) for i in page1["items"]}
    ids3 = {(i["kind"], i["id"]) for i in page3["items"]}
    assert not ids1 & ids3

    seven = client.get("/api/v1/analytics/activity?range=7d&page_size=20").json()
    assert seven["total"] == 7 + 4  # 7 mood days + 4 habit logs


def test_completed_habit_only_in_activity(auth_client):
    client, _ = auth_client
    habit = _habit(client, "Incomplete Habit")
    _log(client, habit["id"], _d(0), False)
    act = client.get("/api/v1/analytics/activity?range=7d").json()
    assert act["total"] == 0
