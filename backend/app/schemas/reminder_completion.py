from pydantic import BaseModel
from datetime import datetime


class ReminderCompletionOut(BaseModel):
    id: int
    reminder_id: int | None
    title: str
    category: str
    completed_at: datetime

    class Config:
        from_attributes = True
