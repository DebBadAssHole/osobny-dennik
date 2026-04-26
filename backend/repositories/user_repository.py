from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.user import User


class UserRepository:
    async def get_by_email(self, email: str, db: AsyncSession) -> User | None:
        res = await db.execute(select(User).where(User.email == email))
        return res.scalar_one_or_none()

    async def create(self, user: User, db: AsyncSession) -> User:
        db.add(user)
        await db.flush()
        return user

