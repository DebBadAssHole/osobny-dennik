from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class Entry(Base):
    __tablename__ = "entries"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(), default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(), default=datetime.utcnow, onupdate=datetime.utcnow
    )

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    category_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("categories.id"), nullable=True, index=True
    )
    template_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("templates.id"), nullable=True, index=True
    )

    user: Mapped["User"] = relationship(back_populates="entries")
    category: Mapped[Optional["Category"]] = relationship(back_populates="entries")
    template: Mapped[Optional["Template"]] = relationship(back_populates="entries")
    reminders: Mapped[List["Reminder"]] = relationship(
        back_populates="entry", cascade="all, delete-orphan"
    )

    def update_content(self, title: str, text: str):
        self.title = title
        self.content = text
        self.updated_at = datetime.utcnow()

    def assign_category(self, category: "Category | None"):
        self.category = category


from models.category import Category  # noqa: E402
from models.reminder import Reminder  # noqa: E402
from models.template import Template  # noqa: E402
from models.user import User  # noqa: E402

