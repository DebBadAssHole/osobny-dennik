from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class Reminder(Base):
    __tablename__ = "reminders"

    id: Mapped[int] = mapped_column(primary_key=True)
    reminder_at: Mapped[datetime] = mapped_column(DateTime(), nullable=False, index=True)
    active: Mapped[bool] = mapped_column(Boolean(), default=True, index=True)
    entry_id: Mapped[int] = mapped_column(ForeignKey("entries.id"), nullable=False, index=True)

    entry: Mapped["Entry"] = relationship(back_populates="reminders")

    def deactivate(self):
        self.active = False


from models.entry import Entry  # noqa: E402

