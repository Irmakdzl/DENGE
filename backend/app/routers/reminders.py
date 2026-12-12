from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timezone, timedelta
from app.db.deps import get_db, get_current_user
from app.models import Reminder, User, ReminderCompletion
from app.schemas.reminder import ReminderCreate, ReminderUpdate, ReminderOut
from app.schemas.reminder_completion import ReminderCompletionOut

router = APIRouter(prefix="/api/reminders", tags=["reminders"])


@router.get("", response_model=List[ReminderOut])
def list_reminders(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    items = db.query(Reminder).filter(Reminder.user_id == current_user.id).order_by(Reminder.remind_at.asc()).all()
    return items


@router.post("", response_model=ReminderOut)
def create_reminder(payload: ReminderCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if payload.recurrence not in ("once", "daily", "weekly"):
        raise HTTPException(status_code=400, detail="Geçersiz tekrar seçimi.")
    if payload.category not in ("İlaç", "Ders", "Kişisel", "Günlük işler", "Diğer"):
        raise HTTPException(status_code=400, detail="Geçersiz kategori.")
    rem = Reminder(
        user_id=current_user.id,
        title=payload.title,
        description=payload.description,
        remind_at=payload.remind_at,
        category=payload.category or "Diğer",
        recurrence=payload.recurrence or "once",
        is_active=payload.is_active if payload.is_active is not None else True,
    )
    db.add(rem)
    db.commit()
    db.refresh(rem)
    return rem


@router.put("/{reminder_id}", response_model=ReminderOut)
def update_reminder(reminder_id: int, payload: ReminderUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    rem = db.query(Reminder).filter(Reminder.id == reminder_id, Reminder.user_id == current_user.id).first()
    if not rem:
        raise HTTPException(status_code=404, detail="Hatırlatma bulunamadı.")
    data = payload.model_dump(exclude_unset=True)
    if "recurrence" in data and data["recurrence"] not in ("once", "daily", "weekly"):
        raise HTTPException(status_code=400, detail="Geçersiz tekrar seçimi.")
    if "category" in data and data["category"] not in ("İlaç", "Ders", "Kişisel", "Günlük işler", "Diğer"):
        raise HTTPException(status_code=400, detail="Geçersiz kategori.")

    # record completion if transitioning to completed
    if data.get("is_completed") is True and rem.is_completed is False:
        comp = ReminderCompletion(
            user_id=current_user.id,
            reminder_id=rem.id,
            title=rem.title,
            category=rem.category,
            completed_at=datetime.now(timezone.utc),
        )
        db.add(comp)

    # If marking completed and recurring, advance to next occurrence instead of staying completed
    if data.get("is_completed") is True and rem.recurrence in ("daily", "weekly") and rem.is_completed is False:
        base = rem.remind_at
        if rem.recurrence == "daily":
            next_dt = base + timedelta(days=1)
        else:
            next_dt = base + timedelta(days=7)
        rem.remind_at = next_dt
        rem.is_completed = False
        rem.completed_at = None
        rem.postponed_until = None
        for k, v in data.items():
            if k in ("is_completed",):
                continue
            setattr(rem, k, v)
        db.commit()
        db.refresh(rem)
        return rem

    # normal update
    if "is_completed" in data:
        if data["is_completed"] is True:
            rem.completed_at = datetime.now(timezone.utc)
            rem.postponed_until = None
        else:
            rem.completed_at = None
    for k, v in data.items():
        if k == "is_completed":
            continue
        setattr(rem, k, v)
    if "is_completed" in data:
        rem.is_completed = data["is_completed"]
    db.commit()
    db.refresh(rem)
    return rem


@router.get("/completions", response_model=List[ReminderCompletionOut])
def list_completions(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    items = (
        db.query(ReminderCompletion)
        .filter(ReminderCompletion.user_id == current_user.id)
        .order_by(ReminderCompletion.completed_at.desc())
        .all()
    )
    return items


@router.delete("/{reminder_id}")
def delete_reminder(reminder_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    rem = db.query(Reminder).filter(Reminder.id == reminder_id, Reminder.user_id == current_user.id).first()
    if not rem:
        raise HTTPException(status_code=404, detail="Hatırlatma bulunamadı.")
    db.delete(rem)
    db.commit()
    return {"ok": True}
