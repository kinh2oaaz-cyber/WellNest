"""Dashboard data endpoint for authenticated users."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from app.core.database import get_db, Habit as HabitModel, HabitLog as HabitLogModel
from app.core.security import get_current_user

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def _start_of_week_utc(dt: datetime) -> datetime:
    """Monday 00:00:00 UTC for the week containing dt."""
    d = dt.replace(hour=0, minute=0, second=0, microsecond=0)
    # Monday=0 ... Sunday=6
    return d - timedelta(days=d.weekday())


@router.get("/")
def dashboard_current_user(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Get current user's dashboard information.

    Habit stats are frequency-aware:
    - daily habits: due today (counted as completed if a completed log exists for today)
    - weekly habits: due this calendar week (Mon-Sun UTC) (counted as completed if any completed log exists this week)
    """
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)
    week_start = _start_of_week_utc(now)
    week_end = week_start + timedelta(days=7)

    active_habits = (
        db.query(HabitModel)
        .filter(
            HabitModel.user_id == current_user.id,
            HabitModel.is_active == True,
        )
        .all()
    )

    due_count = 0
    completed_count = 0
    for habit in active_habits:
        due_count += 1  # each active habit has one current-period opportunity
        if habit.frequency == "weekly":
            log_exists = (
                db.query(HabitLogModel.id)
                .filter(
                    HabitLogModel.user_id == current_user.id,
                    HabitLogModel.habit_id == habit.id,
                    HabitLogModel.completed == True,
                    HabitLogModel.logged_date >= week_start,
                    HabitLogModel.logged_date < week_end,
                )
                .first()
            )
        else:
            # daily (default)
            log_exists = (
                db.query(HabitLogModel.id)
                .filter(
                    HabitLogModel.user_id == current_user.id,
                    HabitLogModel.habit_id == habit.id,
                    HabitLogModel.completed == True,
                    HabitLogModel.logged_date >= today_start,
                    HabitLogModel.logged_date < today_end,
                )
                .first()
            )
        if log_exists:
            completed_count += 1

    return {
        "status": "ok",
        "user": {
            "id": current_user.id,
            "email": current_user.email,
            "full_name": current_user.full_name,
        },
        "stats": {
            "active_habits": len(active_habits),
            "habits_completed_today": completed_count,
            "habits_remaining_today": max(0, due_count - completed_count),
        },
        "message": "Welcome to your WellNest dashboard",
    }
