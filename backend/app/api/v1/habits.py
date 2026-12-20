"""Habit tracking API endpoints for authenticated users."""

from fastapi import APIRouter, Body, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from datetime import date, datetime, timedelta
from typing import Optional

from app.core.database import get_db, Habit as HabitModel, HabitLog as HabitLogModel
from app.core.security import get_current_user

router = APIRouter(prefix="/habits", tags=["habits"])


# Valid habit categories
HABIT_CATEGORIES = [
    "Hydration",
    "Sleep",
    "Physical Activity",
    "Mindfulness",
    "Personal",
]

# Valid frequencies
HABIT_FREQUENCIES = [
    "daily",
    "weekly",
]


def validate_category(category: str) -> bool:
    """Check if the category is valid."""
    return category in HABIT_CATEGORIES


def validate_frequency(frequency: str) -> bool:
    """Check if the frequency is valid."""
    return frequency in HABIT_FREQUENCIES


def normalize_date(date_str: str) -> datetime:
    """Parse and normalize a date string to a canonical tracking date (midnight UTC).

    Tracking-date / timezone policy:
    - The intended tracking date is the calendar date (YYYY-MM-DD) provided by the client.
    - If an ISO datetime is provided, we extract its local calendar date component
      (year, month, day) WITHOUT converting to UTC. This preserves the user's intended
      day (e.g. "2026-04-06T23:30:00+05:00" means April 6, not April 6 UTC-converted).
    - The canonical stored value is midnight UTC for that calendar date:
        datetime(year, month, day, 0, 0, 0)
    - This ensures the DB unique constraint (user_id, habit_id, logged_date) reliably
      prevents duplicate logs for the same intended tracking date, regardless of the
      time-of-day or timezone offset in the input.
    """
    if not isinstance(date_str, str) or not date_str.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Use YYYY-MM-DD.",
        )
    raw = date_str.strip()
    # Handle trailing Z (UTC) which fromisoformat may not accept on all Python versions
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(raw)
    except (ValueError, TypeError):
        # Try date-only
        try:
            parsed_date = date.fromisoformat(raw[:10])
            return datetime(parsed_date.year, parsed_date.month, parsed_date.day, 0, 0, 0)
        except (ValueError, TypeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid date format. Use YYYY-MM-DD.",
            )
    # Extract calendar date component as provided (no UTC conversion)
    return datetime(parsed.year, parsed.month, parsed.day, 0, 0, 0)


def expected_opportunities(frequency: str, start_date: datetime, end_date: datetime) -> int:
    """Calculate the number of expected tracking opportunities for a habit
    within a given date range, based on its frequency.

    - Daily habits: one opportunity per calendar day.
    - Weekly habits: one opportunity per calendar week (7 days).
    """
    if frequency == "daily":
        return max(1, (end_date - start_date).days + 1)
    elif frequency == "weekly":
        # One opportunity per week; calculate full or partial weeks
        days = (end_date - start_date).days + 1
        return max(1, (days + 6) // 7)  # ceil(days / 7)
    return 0


@router.get("/categories")
def get_habit_categories():
    """Get the available habit categories."""
    return {
        "categories": HABIT_CATEGORIES,
    }


@router.get("/frequencies")
def get_habit_frequencies():
    """Get the available habit frequencies."""
    return {
        "frequencies": HABIT_FREQUENCIES,
    }


@router.get("/logs")
def get_all_habit_logs(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
):
    """Get all habit logs for the authenticated user with optional date filtering."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    query = db.query(HabitLogModel).filter(
        HabitLogModel.user_id == current_user.id,
    )

    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
            query = query.filter(HabitLogModel.logged_date >= start_dt)
        except (ValueError, TypeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid start_date format. Use YYYY-MM-DD.",
            )

    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
            end_dt = end_dt.replace(hour=23, minute=59, second=59)
            query = query.filter(HabitLogModel.logged_date <= end_dt)
        except (ValueError, TypeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid end_date format. Use YYYY-MM-DD.",
            )

    logs = query.order_by(HabitLogModel.logged_date.desc()).all()

    return {
        "logs": [
            {
                "id": log.id,
                "habit_id": log.habit_id,
                "user_id": log.user_id,
                "logged_date": log.logged_date.isoformat(),
                "completed": log.completed,
                "value": log.value,
                "unit": log.unit,
                "notes": log.notes,
                "created_at": log.created_at.isoformat() if log.created_at else None,
            }
            for log in logs
        ],
        "total": len(logs),
    }


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_habit(
    response: Response,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
    name: str = Body(...),
    description: Optional[str] = Body(None),
    category: str = Body(...),
    target_value: Optional[int] = Body(None),
    target_unit: Optional[str] = Body(None),
    frequency: str = Body("daily"),
    is_active: bool = Body(True),
):
    """Create a new habit for the authenticated user."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # Validate category
    if not validate_category(category):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid category. Must be one of: {', '.join(HABIT_CATEGORIES)}",
        )

    # Validate frequency
    if not validate_frequency(frequency):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid frequency. Must be one of: {', '.join(HABIT_FREQUENCIES)}",
        )

    # Validate target_value if provided
    if target_value is not None and target_value < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target value must be a non-negative number",
        )

    # Create habit
    db_habit = HabitModel(
        user_id=current_user.id,
        name=name,
        description=description,
        category=category,
        target_value=target_value,
        target_unit=target_unit,
        frequency=frequency,
        is_active=is_active,
    )
    db.add(db_habit)
    db.commit()
    db.refresh(db_habit)

    response.status_code = status.HTTP_201_CREATED
    return {
        "id": db_habit.id,
        "user_id": db_habit.user_id,
        "name": db_habit.name,
        "description": db_habit.description,
        "category": db_habit.category,
        "target_value": db_habit.target_value,
        "target_unit": db_habit.target_unit,
        "frequency": db_habit.frequency,
        "is_active": db_habit.is_active,
        "created_at": db_habit.created_at.isoformat() if db_habit.created_at else None,
        "updated_at": db_habit.updated_at.isoformat() if db_habit.updated_at else None,
        "message": "Habit created successfully",
    }


@router.get("/")
def list_habits(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
    is_active: Optional[bool] = Query(None),
):
    """List the authenticated user's habits."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    query = db.query(HabitModel).filter(HabitModel.user_id == current_user.id)

    if is_active is not None:
        query = query.filter(HabitModel.is_active == is_active)

    habits = query.order_by(HabitModel.created_at.desc()).all()

    return {
        "habits": [
            {
                "id": habit.id,
                "user_id": habit.user_id,
                "name": habit.name,
                "description": habit.description,
                "category": habit.category,
                "target_value": habit.target_value,
                "target_unit": habit.target_unit,
                "frequency": habit.frequency,
                "is_active": habit.is_active,
                "created_at": habit.created_at.isoformat() if habit.created_at else None,
                "updated_at": habit.updated_at.isoformat() if habit.updated_at else None,
            }
            for habit in habits
        ],
        "total": len(habits),
    }


@router.get("/{habit_id}")
def get_habit(
    habit_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """Get a specific habit by ID."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    habit = (
        db.query(HabitModel)
        .filter(
            HabitModel.id == habit_id,
            HabitModel.user_id == current_user.id,
        )
        .first()
    )

    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found",
        )

    return {
        "id": habit.id,
        "user_id": habit.user_id,
        "name": habit.name,
        "description": habit.description,
        "category": habit.category,
        "target_value": habit.target_value,
        "target_unit": habit.target_unit,
        "frequency": habit.frequency,
        "is_active": habit.is_active,
        "created_at": habit.created_at.isoformat() if habit.created_at else None,
        "updated_at": habit.updated_at.isoformat() if habit.updated_at else None,
    }


@router.put("/{habit_id}")
def update_habit(
    habit_id: int,
    response: Response,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
    name: Optional[str] = Body(None),
    description: Optional[str] = Body(None),
    category: Optional[str] = Body(None),
    target_value: Optional[int] = Body(None),
    target_unit: Optional[str] = Body(None),
    frequency: Optional[str] = Body(None),
    is_active: Optional[bool] = Body(None),
):
    """Update an existing habit."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    habit = (
        db.query(HabitModel)
        .filter(
            HabitModel.id == habit_id,
            HabitModel.user_id == current_user.id,
        )
        .first()
    )

    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found",
        )

    if name is not None:
        habit.name = name

    if description is not None:
        habit.description = description

    if category is not None:
        if not validate_category(category):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid category. Must be one of: {', '.join(HABIT_CATEGORIES)}",
            )
        habit.category = category

    if target_value is not None:
        if target_value < 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Target value must be a non-negative number",
            )
        habit.target_value = target_value

    if target_unit is not None:
        habit.target_unit = target_unit

    if frequency is not None:
        if not validate_frequency(frequency):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid frequency. Must be one of: {', '.join(HABIT_FREQUENCIES)}",
            )
        habit.frequency = frequency

    if is_active is not None:
        habit.is_active = is_active

    db.commit()

    # Re-query to get fresh data
    updated_habit = (
        db.query(HabitModel)
        .filter(HabitModel.id == habit.id)
        .first()
    )

    response.status_code = status.HTTP_200_OK
    return {
        "id": updated_habit.id,
        "user_id": updated_habit.user_id,
        "name": updated_habit.name,
        "description": updated_habit.description,
        "category": updated_habit.category,
        "target_value": updated_habit.target_value,
        "target_unit": updated_habit.target_unit,
        "frequency": updated_habit.frequency,
        "is_active": updated_habit.is_active,
        "created_at": updated_habit.created_at.isoformat() if updated_habit.created_at else None,
        "updated_at": updated_habit.updated_at.isoformat() if updated_habit.updated_at else None,
        "message": "Habit updated successfully",
    }


@router.delete("/{habit_id}")
def delete_habit(
    habit_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """Delete a habit and all its associated logs."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    habit = (
        db.query(HabitModel)
        .filter(
            HabitModel.id == habit_id,
            HabitModel.user_id == current_user.id,
        )
        .first()
    )

    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found",
        )

    # Delete associated logs first
    db.query(HabitLogModel).filter(HabitLogModel.habit_id == habit_id).delete()

    # Delete the habit
    db.delete(habit)
    db.commit()

    return {"message": "Habit deleted successfully"}


@router.get("/{habit_id}/logs")
def get_habit_logs(
    habit_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
):
    """Get logs for a specific habit."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # Verify habit ownership
    habit = (
        db.query(HabitModel)
        .filter(
            HabitModel.id == habit_id,
            HabitModel.user_id == current_user.id,
        )
        .first()
    )

    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found",
        )

    query = db.query(HabitLogModel).filter(
        HabitLogModel.habit_id == habit_id,
        HabitLogModel.user_id == current_user.id,
    )

    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
            query = query.filter(HabitLogModel.logged_date >= start_dt)
        except (ValueError, TypeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid start_date format. Use YYYY-MM-DD.",
            )

    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
            end_dt = end_dt.replace(hour=23, minute=59, second=59)
            query = query.filter(HabitLogModel.logged_date <= end_dt)
        except (ValueError, TypeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid end_date format. Use YYYY-MM-DD.",
            )

    logs = query.order_by(HabitLogModel.logged_date.desc()).all()

    return {
        "habit_id": habit_id,
        "habit_name": habit.name,
        "target_value": habit.target_value,
        "target_unit": habit.target_unit,
        "logs": [
            {
                "id": log.id,
                "habit_id": log.habit_id,
                "user_id": log.user_id,
                "logged_date": log.logged_date.isoformat(),
                "completed": log.completed,
                "value": log.value,
                "unit": log.unit,
                "notes": log.notes,
                "created_at": log.created_at.isoformat() if log.created_at else None,
            }
            for log in logs
        ],
        "total": len(logs),
    }


@router.post("/{habit_id}/logs", status_code=status.HTTP_201_CREATED)
def create_or_update_habit_log(
    response: Response,
    habit_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
    logged_date: str = Body(...),
    completed: bool = Body(False),
    value: Optional[int] = Body(None),
    unit: Optional[str] = Body(None),
    notes: Optional[str] = Body(None),
):
    """Create or update a daily progress log for a habit."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # Verify habit ownership
    habit = (
        db.query(HabitModel)
        .filter(
            HabitModel.id == habit_id,
            HabitModel.user_id == current_user.id,
        )
        .first()
    )

    if habit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found",
        )

    # Validate logged_date using shared normalization (timezone-safe)
    logged_date_normalized = normalize_date(logged_date)

    # Validate value if provided
    if value is not None and value < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Value must be a non-negative number",
        )

    # Upsert: update existing log for this (user, habit, tracking_date) if present.
    # DB-level unique constraint (user_id, habit_id, logged_date) is the final guard
    # against duplicates (including concurrent requests).
    existing = (
        db.query(HabitLogModel)
        .filter(
            HabitLogModel.habit_id == habit_id,
            HabitLogModel.user_id == current_user.id,
            HabitLogModel.logged_date == logged_date_normalized,
        )
        .first()
    )

    if existing:
        existing.completed = completed
        existing.value = value
        existing.unit = unit
        existing.notes = notes
        existing.logged_date = logged_date_normalized
        db.commit()
        response.status_code = status.HTTP_200_OK
        return {
            "id": existing.id,
            "habit_id": existing.habit_id,
            "user_id": existing.user_id,
            "logged_date": existing.logged_date.isoformat(),
            "completed": existing.completed,
            "value": existing.value,
            "unit": existing.unit,
            "notes": existing.notes,
            "created_at": existing.created_at.isoformat() if existing.created_at else None,
            "message": "Habit log updated successfully",
        }

    # Create new log (handle race where a concurrent request inserted first)
    db_log = HabitLogModel(
        habit_id=habit_id,
        user_id=current_user.id,
        logged_date=logged_date_normalized,
        completed=completed,
        value=value,
        unit=unit,
        notes=notes,
    )
    db.add(db_log)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        # Concurrent insert won the race; update the existing row instead.
        existing = (
            db.query(HabitLogModel)
            .filter(
                HabitLogModel.habit_id == habit_id,
                HabitLogModel.user_id == current_user.id,
                HabitLogModel.logged_date == logged_date_normalized,
            )
            .first()
        )
        if existing is None:
            raise
        existing.completed = completed
        existing.value = value
        existing.unit = unit
        existing.notes = notes
        db.commit()
        response.status_code = status.HTTP_200_OK
        return {
            "id": existing.id,
            "habit_id": existing.habit_id,
            "user_id": existing.user_id,
            "logged_date": existing.logged_date.isoformat(),
            "completed": existing.completed,
            "value": existing.value,
            "unit": existing.unit,
            "notes": existing.notes,
            "created_at": existing.created_at.isoformat() if existing.created_at else None,
            "message": "Habit log updated successfully",
        }

    db.refresh(db_log)
    response.status_code = status.HTTP_201_CREATED
    return {
        "id": db_log.id,
        "habit_id": db_log.habit_id,
        "user_id": db_log.user_id,
        "logged_date": db_log.logged_date.isoformat(),
        "completed": db_log.completed,
        "value": db_log.value,
        "unit": db_log.unit,
        "notes": db_log.notes,
        "created_at": db_log.created_at.isoformat() if db_log.created_at else None,
        "message": "Habit log created successfully",
    }