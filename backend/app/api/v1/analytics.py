"""Progress Analytics API.

Authenticated, user-scoped aggregates over existing wellness data:
mood entries, habits and habit logs. No data is fabricated: every number is
computed from database records belonging to the current user.

Date handling: the app stores mood entry dates and habit log dates as
midnight-normalized timestamps. Analytics uses UTC calendar dates and
inclusive day windows [start 00:00, end+1 day 00:00), matching that storage
convention. Habit frequency rules follow the Healthy Habits module:
- daily: one opportunity per calendar day
- weekly: one opportunity per 7-day block (ceil(days / 7))
"""

import math
from datetime import date, datetime, time, timedelta
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, literal, select, union_all
from sqlalchemy.orm import Session

from app.core.database import (
    get_db,
    Habit as HabitModel,
    HabitLog as HabitLogModel,
    MoodEntry as MoodEntryModel,
)
from app.core.security import get_current_user
from app.api.v1.moods import MOOD_SCALE

router = APIRouter(prefix="/analytics", tags=["analytics"])

RangeKey = Literal["7d", "30d", "90d", "all"]
RANGE_DAYS = {"7d": 7, "30d": 30, "90d": 90}
WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


# ----------------------------- helpers -------------------------------------

def _require_user(current_user):
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    return current_user


def _today() -> date:
    return datetime.utcnow().date()


def _resolve_window(db: Session, user_id: int, range_key: RangeKey) -> tuple[Optional[date], date]:
    """Return (start_date or None for no bound, end_date) inclusive."""
    end = _today()
    days = RANGE_DAYS.get(range_key)
    if days:
        return end - timedelta(days=days - 1), end

    # All time: start from the earliest stored record, if any.
    mood_min = (
        db.query(func.min(MoodEntryModel.entry_date))
        .filter(MoodEntryModel.user_id == user_id)
        .scalar()
    )
    log_min = (
        db.query(func.min(HabitLogModel.logged_date))
        .filter(HabitLogModel.user_id == user_id)
        .scalar()
    )
    candidates = [c for c in (mood_min, log_min) if c is not None]
    if not candidates:
        return None, end
    return min(candidates).date(), end


def _bounds(start: Optional[date], end: date):
    end_exclusive = datetime.combine(end + timedelta(days=1), time.min)
    start_dt = datetime.combine(start, time.min) if start else None
    return start_dt, end_exclusive


def _pct(completed: int, expected: int) -> Optional[float]:
    if expected <= 0:
        return None
    return round((completed / expected) * 100, 1)


def _bucket_start(d: date) -> date:
    """Monday of the week containing d (matches the dashboard week rule)."""
    return d - timedelta(days=d.weekday())


def _short_label(d: date) -> str:
    return d.strftime("%b %d").replace(" 0", " ")


def _mood_distribution(rows) -> list[dict]:
    counts = {level: count for level, count in rows}
    out = []
    for level in sorted(MOOD_SCALE.keys(), reverse=True):
        out.append(
            {
                "level": level,
                "label": MOOD_SCALE[level]["label"],
                "count": counts.get(level, 0),
            }
        )
    return out


def _trend(daily_rows, start: Optional[date], end: date, granularity: str) -> list[dict]:
    """Fill a complete series from per-day (date, count, avg) aggregates."""
    by_day = {row[0]: (row[1], float(row[2]) if row[2] is not None else None) for row in daily_rows}
    series: list[dict] = []

    if granularity == "daily":
        current = start or end
        while current <= end:
            count, avg = by_day.get(current, (0, None))
            series.append(
                {
                    "bucket_start": current.isoformat(),
                    "label": _short_label(current),
                    "entries": count,
                    "average_mood": round(avg, 2) if avg is not None else None,
                }
            )
            current += timedelta(days=1)
        return series

    # Weekly buckets (Monday-Sunday).
    first = _bucket_start(start or end)
    current = first
    while current <= end:
        bucket_end = current + timedelta(days=6)
        total = 0
        weighted = 0.0
        for day, (count, avg) in by_day.items():
            if current <= day <= bucket_end and avg is not None:
                total += count
                weighted += avg * count
        series.append(
            {
                "bucket_start": current.isoformat(),
                "label": _short_label(current),
                "entries": total,
                "average_mood": round(weighted / total, 2) if total else None,
            }
        )
        current += timedelta(days=7)
    return series


def _habit_activity_series(log_rows, start: Optional[date], end: date, granularity: str) -> list[dict]:
    completed_by_day: dict[date, int] = {}
    for _, logged_date, completed in log_rows:
        if completed:
            day = logged_date.date()
            completed_by_day[day] = completed_by_day.get(day, 0) + 1

    series: list[dict] = []
    if granularity == "daily":
        current = start or end
        while current <= end:
            series.append(
                {
                    "bucket_start": current.isoformat(),
                    "label": _short_label(current),
                    "completed": completed_by_day.get(current, 0),
                }
            )
            current += timedelta(days=1)
        return series

    first = _bucket_start(start or end)
    current = first
    while current <= end:
        bucket_end = current + timedelta(days=6)
        count = sum(v for d, v in completed_by_day.items() if current <= d <= bucket_end)
        series.append(
            {
                "bucket_start": current.isoformat(),
                "label": _short_label(current),
                "completed": count,
            }
        )
        current += timedelta(days=7)
    return series


# ----------------------------- endpoints -----------------------------------

@router.get("/summary")
def analytics_summary(
    range_key: RangeKey = Query("30d", alias="range", description="Time range: 7d, 30d, 90d or all"),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """User-scoped analytics for moods and habits over the selected range."""
    user = _require_user(current_user)
    start, end = _resolve_window(db, user.id, range_key)
    start_dt, end_dt = _bounds(start, end)

    # ------------------------- Moods ---------------------------------------
    mood_daily_rows = (
        db.query(
            func.date(MoodEntryModel.entry_date).label("day"),
            func.count(MoodEntryModel.id),
            func.avg(MoodEntryModel.mood_level),
        )
        .filter(MoodEntryModel.user_id == user.id)
        .filter(
            *(
                [MoodEntryModel.entry_date >= start_dt, MoodEntryModel.entry_date < end_dt]
                if start_dt is not None
                else []
            )
        )
        .group_by(func.date(MoodEntryModel.entry_date))
        .order_by(func.date(MoodEntryModel.entry_date))
        .all()
    )

    mood_total = sum(row[1] for row in mood_daily_rows)
    weighted_sum = sum((float(row[2]) * row[1]) for row in mood_daily_rows if row[2] is not None)
    average_mood = round(weighted_sum / mood_total, 2) if mood_total else None
    days_with_mood = len(mood_daily_rows)

    dist_query = db.query(MoodEntryModel.mood_level, func.count(MoodEntryModel.id)).filter(
        MoodEntryModel.user_id == user.id
    )
    if start_dt is not None:
        dist_query = dist_query.filter(
            MoodEntryModel.entry_date >= start_dt,
            MoodEntryModel.entry_date < end_dt,
        )
    distribution = _mood_distribution(
        dist_query.group_by(MoodEntryModel.mood_level).all()
    )

    granularity = "daily" if range_key in ("7d", "30d") else "weekly"
    mood_trend = _trend(mood_daily_rows, start, end, granularity)

    # ------------------------- Habits --------------------------------------
    active_habits = (
        db.query(HabitModel)
        .filter(HabitModel.user_id == user.id, HabitModel.is_active == True)  # noqa: E712
        .order_by(HabitModel.created_at.asc(), HabitModel.id.asc())
        .all()
    )

    log_query = db.query(
        HabitLogModel.habit_id,
        HabitLogModel.logged_date,
        HabitLogModel.completed,
    ).filter(HabitLogModel.user_id == user.id)
    if start_dt is not None:
        log_query = log_query.filter(
            HabitLogModel.logged_date >= start_dt,
            HabitLogModel.logged_date < end_dt,
        )
    log_rows = log_query.all()

    logs_by_habit: dict[int, list] = {}
    for habit_id, logged_date, completed in log_rows:
        logs_by_habit.setdefault(habit_id, []).append((logged_date.date(), bool(completed)))

    habit_items = []
    total_completed = 0
    total_expected = 0
    for habit in active_habits:
        habit_start = start
        if habit.created_at is not None:
            created_day = habit.created_at.date()
            habit_start = max(created_day, start) if start else created_day
        if habit_start is None or habit_start > end:
            expected = 0
        else:
            days = (end - habit_start).days + 1
            expected = days if habit.frequency != "weekly" else max(1, math.ceil(days / 7))

        entries = [
            (d, c)
            for d, c in logs_by_habit.get(habit.id, [])
            if habit_start is None or d >= habit_start
        ]
        if habit.frequency == "weekly":
            buckets = {
                (d - habit_start).days // 7
                for d, c in entries
                if c and habit_start is not None
            }
            completed = len([b for b in buckets if 0 <= b < max(expected, 1)])
        else:
            completed = len({d for d, c in entries if c})
        completed = min(completed, expected) if expected else completed

        total_completed += completed
        total_expected += expected
        habit_items.append(
            {
                "id": habit.id,
                "name": habit.name,
                "category": habit.category,
                "frequency": habit.frequency,
                "is_active": bool(habit.is_active),
                "completed": completed,
                "expected": expected,
                "completion_rate_percent": _pct(completed, expected),
            }
        )

    weekday_counts = [0] * 7
    for _, logged_date, completed in log_rows:
        if completed:
            weekday_counts[logged_date.date().weekday()] += 1
    by_weekday = [
        {"weekday": i, "label": WEEKDAY_LABELS[i], "completed": weekday_counts[i]}
        for i in range(7)
    ]
    most_active = None
    if any(weekday_counts):
        most_active = WEEKDAY_LABELS[weekday_counts.index(max(weekday_counts))]

    habit_activity = _habit_activity_series(log_rows, start, end, granularity)

    # ------------------------- Response ------------------------------------
    return {
        "range": {
            "key": range_key,
            "start_date": start.isoformat() if start else None,
            "end_date": end.isoformat(),
            "days": ((end - start).days + 1) if start else None,
            "trend_granularity": granularity,
            "timezone_note": "Calendar dates are UTC, matching the app's stored midnight-normalized dates.",
        },
        "overview": {
            "mood_entries": mood_total,
            "days_with_mood": days_with_mood,
            "active_habits": len(active_habits),
            "habit_completion_rate_percent": _pct(total_completed, total_expected),
        },
        "moods": {
            "total_entries": mood_total,
            "days_with_entries": days_with_mood,
            "average_mood": average_mood,
            "distribution": distribution,
            "trend": mood_trend,
        },
        "habits": {
            "active_habits": len(active_habits),
            "completed": total_completed,
            "expected": total_expected,
            "completion_rate_percent": _pct(total_completed, total_expected),
            "habits": habit_items,
            "activity": habit_activity,
            "by_weekday": by_weekday,
            "most_active_weekday": most_active,
        },
    }


@router.get("/activity")
def analytics_activity(
    range_key: RangeKey = Query("30d", alias="range", description="Time range: 7d, 30d, 90d or all"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Paginated wellness activity history (mood check-ins and habit completions).

    Self-care sessions are intentionally absent because the app does not
    persist them.
    """
    user = _require_user(current_user)
    start, end = _resolve_window(db, user.id, range_key)
    start_dt, end_dt = _bounds(start, end)

    mood_sel = select(
        literal("mood").label("kind"),
        MoodEntryModel.id.label("source_id"),
        MoodEntryModel.entry_date.label("event_date"),
        MoodEntryModel.mood_label.label("label"),
        func.coalesce(MoodEntryModel.note, "").label("detail"),
    ).where(MoodEntryModel.user_id == user.id)
    habit_sel = (
        select(
            literal("habit").label("kind"),
            HabitLogModel.id.label("source_id"),
            HabitLogModel.logged_date.label("event_date"),
            HabitModel.name.label("label"),
            func.coalesce(HabitLogModel.notes, "").label("detail"),
        )
        .select_from(HabitLogModel)
        .join(HabitModel, HabitModel.id == HabitLogModel.habit_id)
        .where(HabitLogModel.user_id == user.id, HabitLogModel.completed == True)  # noqa: E712
    )
    if start_dt is not None:
        mood_sel = mood_sel.where(
            MoodEntryModel.entry_date >= start_dt, MoodEntryModel.entry_date < end_dt
        )
        habit_sel = habit_sel.where(
            HabitLogModel.logged_date >= start_dt, HabitLogModel.logged_date < end_dt
        )

    combined = union_all(mood_sel, habit_sel).subquery()
    total = db.query(func.count()).select_from(combined).scalar() or 0
    rows = (
        db.query(combined)
        .order_by(combined.c.event_date.desc(), combined.c.kind.asc(), combined.c.source_id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return {
        "items": [
            {
                "kind": row.kind,
                "id": row.source_id,
                "date": row.event_date.date().isoformat(),
                "label": row.label,
                "detail": row.detail or "",
            }
            for row in rows
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total else 0,
    }
