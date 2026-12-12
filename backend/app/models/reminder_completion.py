from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.db.session import Base


class ReminderCompletion(Base):
    __tablename__ = "reminder_completions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    reminder_id = Column(Integer, ForeignKey("reminders.id"), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    category = Column(String(50), nullable=False)
    completed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
