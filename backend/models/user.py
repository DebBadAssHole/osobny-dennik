from __future__ import annotations

from datetime import datetime
from typing import List

import bcrypt
from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(), default=datetime.utcnow)

    entries: Mapped[List["Entry"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    categories: Mapped[List["Category"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    templates: Mapped[List["Template"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    backups: Mapped[List["Backup"]] = relationship(back_populates="user", cascade="all, delete-orphan")

    def verify_password(self, raw_password: str) -> bool:
        return bcrypt.checkpw(raw_password.encode("utf-8"), self.password_hash.encode("utf-8"))

    @staticmethod
    def hash_password(raw_password: str) -> str:
        hashed = bcrypt.hashpw(raw_password.encode("utf-8"), bcrypt.gensalt(rounds=12))
        return hashed.decode("utf-8")


from models.backup import Backup  # noqa: E402
from models.category import Category  # noqa: E402
from models.entry import Entry  # noqa: E402
from models.template import Template  # noqa: E402

