from __future__ import annotations

from typing import Optional

from sqlalchemy import desc, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from models.category import Category
from models.entry import Entry


class EntryRepository:
    async def create(self, entry: Entry, db: AsyncSession) -> Entry:
        db.add(entry)
        await db.flush()
        return entry

    async def get_by_id(self, entry_id: int, user_id: int, db: AsyncSession) -> Entry | None:
        res = await db.execute(
            select(Entry)
            .where(Entry.id == entry_id, Entry.user_id == user_id)
            .options(selectinload(Entry.category), selectinload(Entry.reminders))
        )
        return res.scalar_one_or_none()

    async def list(
        self,
        user_id: int,
        category: Optional[str],
        keyword: Optional[str],
        db: AsyncSession,
    ) -> list[Entry]:
        stmt = (
            select(Entry)
            .where(Entry.user_id == user_id)
            .options(selectinload(Entry.category), selectinload(Entry.reminders))
            .order_by(desc(Entry.updated_at))
        )
        if keyword:
            like = f"%{keyword.strip()}%"
            stmt = stmt.where(or_(Entry.title.ilike(like), Entry.content.ilike(like)))

        if category:
            stmt = stmt.join(Category, Entry.category_id == Category.id).where(Category.name == category)

        res = await db.execute(stmt)
        return list(res.scalars().all())

    async def delete(self, entry: Entry, db: AsyncSession):
        await db.delete(entry)

