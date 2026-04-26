from __future__ import annotations

from typing import List, Optional

from sqlalchemy import Boolean, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class Template(Base):
    __tablename__ = "templates"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    content_template: Mapped[str] = mapped_column(Text, nullable=False)
    is_system: Mapped[bool] = mapped_column(Boolean(), default=False)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)

    user: Mapped[Optional["User"]] = relationship(back_populates="templates")
    entries: Mapped[List["Entry"]] = relationship(back_populates="template")

    def pouzit(self) -> str:
        return self.content_template

    def zobrazit(self) -> str:
        return f"{self.name}: {self.content_template[:100]}"


from models.entry import Entry  # noqa: E402
from models.user import User  # noqa: E402

