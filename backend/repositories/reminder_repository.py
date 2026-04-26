from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from models.reminder import Reminder


class ReminderRepository:
    async def create(self, reminder: Reminder, db: AsyncSession) -> Reminder:
        db.add(reminder)
        await db.flush()
        return reminder

    async def get_by_id(self, reminder_id: int, db: AsyncSession) -> Reminder | None:
        res = await db.execute(
            select(Reminder)
            .where(Reminder.id == reminder_id)
            .options(selectinload(Reminder.entry))
        )
        return res.scalar_one_or_none()

    async def list_for_entry(self, entry_id: int, db: AsyncSession) -> list[Reminder]:
        res = await db.execute(select(Reminder).where(Reminder.entry_id == entry_id).order_by(Reminder.reminder_at.asc()))
        return list(res.scalars().all())

    async def list_due_for_user(self, user_id: int, db: AsyncSession) -> list[Reminder]:
        # Join via entry relationship to enforce user_id
        now = datetime.utcnow()
        res = await db.execute(
            select(Reminder)
            .join(Reminder.entry)
            .where(Reminder.active == True, Reminder.reminder_at <= now, Reminder.entry.has(user_id=user_id))
            .options(selectinload(Reminder.entry))
        )
        return list(res.scalars().all())

    async def delete(self, reminder: Reminder, db: AsyncSession):
        await db.delete(reminder)

