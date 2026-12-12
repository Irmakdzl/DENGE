from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class ReminderCreate(BaseModel):
    title: str
    description: Optional[str] = None
    remind_at: datetime
    category: Optional[str] = "Diğer"
    recurrence: Optional[str] = "once"
    is_active: Optional[bool] = True


class ReminderUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    remind_at: Optional[datetime] = None
    category: Optional[str] = None
    recurrence: Optional[str] = None
    is_active: Optional[bool] = None
    is_completed: Optional[bool] = None
    postponed_until: Optional[datetime] = None


class ReminderOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    remind_at: datetime
    category: str
    recurrence: str
    is_active: bool
    is_completed: bool
    completed_at: Optional[datetime] = None
    postponed_until: Optional[datetime] = None

    class Config:
        from_attributes = True
