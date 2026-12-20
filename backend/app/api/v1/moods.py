"""Mood tracking API endpoints for authenticated users."""

from fastapi import APIRouter, Body, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session
from datetime import date, datetime, timedelta
from typing import Optional

from app.core.database import get_db, MoodEntry as MoodEntryModel
from app.core.security import get_current_user

router = APIRouter(prefix="/moods", tags=["moods"])


# Mood scale definitions
MOOD_SCALE = {
    5: {"label": "Very Happy", "icon": "😊", "color": "#8BC34A"},
    4: {"label": "Happy", "icon": "🙂", "color": "#4CAF50"},
    3: {"label": "Neutral", "icon": "😐", "color": "#FFC107"},
    2: {"label": "Sad", "icon": "☹️", "color": "#FF9800"},
    1: {"label": "Very Sad", "icon": "😢", "color": "#F44336"},
}


def get_mood_info(mood_level: int) -> dict:
    """Get mood label and icon for a given level (1-5)."""
    return MOOD_SCALE.get(mood_level, MOOD_SCALE[3])


@router.get("/scale")
def get_mood_scale():
    """Get the available mood scale options."""
    return {
        "scale": [
            {
                "level": level,
                "label": info["label"],
                "icon": info["icon"],
                "color": info["color"],
            }
            for level, info in sorted(MOOD_SCALE.items(), reverse=True)
        ]
    }


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_mood_entry(
    response: Response,
    mood_level: int = Body(..., ge=1, le=5),
    note: Optional[str] = Body(None),
    entry_date: str = Body(...),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """Create or update a daily mood entry."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    # Validate entry_date
    try:
        entry_dt = datetime.fromisoformat(entry_date)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Use YYYY-MM-DD.",
        )

    # Normalize to date only (start of day)
    entry_date_normalized = entry_dt.replace(
        hour=0, minute=0, second=0, microsecond=0
    )

    # Check if entry already exists for this user and date
    existing = (
        db.query(MoodEntryModel)
        .filter(
            MoodEntryModel.user_id == current_user.id,
            MoodEntryModel.entry_date == entry_date_normalized,
        )
        .first()
    )

    mood_info = get_mood_info(mood_level)

    if existing:
        # Update existing entry
        existing.mood_level = mood_level
        existing.mood_label = mood_info["label"]
        existing.note = note
        existing.entry_date = entry_date_normalized
        db.commit()
        db.refresh(existing)
        response.status_code = status.HTTP_200_OK
        return {
            "id": existing.id,
            "user_id": existing.user_id,
            "mood_level": existing.mood_level,
            "mood_label": existing.mood_label,
            "note": existing.note,
            "entry_date": existing.entry_date.isoformat(),
            "message": "Mood entry updated successfully",
        }

    # Create new entry
    db_mood = MoodEntryModel(
        user_id=current_user.id,
        mood_level=mood_level,
        mood_label=mood_info["label"],
        note=note,
        entry_date=entry_date_normalized,
    )
    db.add(db_mood)
    db.commit()
    db.refresh(db_mood)

    return {
        "id": db_mood.id,
        "user_id": db_mood.user_id,
        "mood_level": db_mood.mood_level,
        "mood_label": db_mood.mood_label,
        "note": db_mood.note,
        "entry_date": db_mood.entry_date.isoformat(),
        "created_at": db_mood.created_at.isoformat() if db_mood.created_at else None,
        "message": "Mood entry created successfully",
    }


@router.get("/")
def list_mood_entries(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
):
    """List mood entries for the current user with optional date range filtering."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    query = db.query(MoodEntryModel).filter(
        MoodEntryModel.user_id == current_user.id
    )

    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
            query = query.filter(MoodEntryModel.entry_date >= start_dt)
        except (ValueError, TypeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid start_date format. Use YYYY-MM-DD.",
            )

    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
            # Include the full end date
            end_dt = end_dt.replace(hour=23, minute=59, second=59)
            query = query.filter(MoodEntryModel.entry_date <= end_dt)
        except (ValueError, TypeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid end_date format. Use YYYY-MM-DD.",
            )

    entries = query.order_by(MoodEntryModel.entry_date.desc()).all()

    return {
        "entries": [
            {
                "id": entry.id,
                "user_id": entry.user_id,
                "mood_level": entry.mood_level,
                "mood_label": entry.mood_label,
                "note": entry.note,
                "entry_date": entry.entry_date.isoformat(),
                "created_at": entry.created_at.isoformat() if entry.created_at else None,
            }
            for entry in entries
        ],
        "total": len(entries),
    }


@router.get("/{entry_id}")
def get_mood_entry(
    entry_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """Get a specific mood entry by ID."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    entry = (
        db.query(MoodEntryModel)
        .filter(
            MoodEntryModel.id == entry_id,
            MoodEntryModel.user_id == current_user.id,
        )
        .first()
    )

    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mood entry not found",
        )

    return {
        "id": entry.id,
        "user_id": entry.user_id,
        "mood_level": entry.mood_level,
        "mood_label": entry.mood_label,
        "note": entry.note,
        "entry_date": entry.entry_date.isoformat(),
        "created_at": entry.created_at.isoformat() if entry.created_at else None,
    }


@router.put("/{entry_id}")
def update_mood_entry(
    entry_id: int,
    mood_level: int = Body(None, ge=1, le=5),
    note: Optional[str] = Body(None),
    entry_date: Optional[str] = Body(None),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """Update an existing mood entry."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    entry = (
        db.query(MoodEntryModel)
        .filter(
            MoodEntryModel.id == entry_id,
            MoodEntryModel.user_id == current_user.id,
        )
        .first()
    )

    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mood entry not found",
        )

    if mood_level is not None:
        mood_info = get_mood_info(mood_level)
        entry.mood_level = mood_level
        entry.mood_label = mood_info["label"]

    if note is not None:
        entry.note = note

    if entry_date is not None:
        try:
            entry_dt = datetime.fromisoformat(entry_date)
            entry.entry_date = entry_dt.replace(
                hour=0, minute=0, second=0, microsecond=0
            )
        except (ValueError, TypeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid date format. Use YYYY-MM-DD.",
            )

    db.commit()
    # Re-query to get fresh data including created_at
    updated_entry = (
        db.query(MoodEntryModel)
        .filter(MoodEntryModel.id == entry.id)
        .first()
    )

    return {
        "id": updated_entry.id,
        "user_id": updated_entry.user_id,
        "mood_level": updated_entry.mood_level,
        "mood_label": updated_entry.mood_label,
        "note": updated_entry.note,
        "entry_date": updated_entry.entry_date.isoformat(),
        "created_at": updated_entry.created_at.isoformat() if updated_entry.created_at else None,
        "message": "Mood entry updated successfully",
    }


@router.delete("/{entry_id}")
def delete_mood_entry(
    entry_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    """Delete a mood entry."""
    if current_user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )

    entry = (
        db.query(MoodEntryModel)
        .filter(
            MoodEntryModel.id == entry_id,
            MoodEntryModel.user_id == current_user.id,
        )
        .first()
    )

    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mood entry not found",
        )

    db.delete(entry)
    db.commit()

    return {"message": "Mood entry deleted successfully"}