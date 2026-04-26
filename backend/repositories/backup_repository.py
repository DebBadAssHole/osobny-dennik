from __future__ import annotations

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.backup import Backup


class BackupRepository:
    async def create(self, backup: Backup, db: AsyncSession) -> Backup:
        db.add(backup)
        await db.flush()
        return backup

    async def get_last_for_user(self, user_id: int, db: AsyncSession) -> Backup | None:
        res = await db.execute(select(Backup).where(Backup.user_id == user_id).order_by(desc(Backup.created_at)).limit(1))
        return res.scalar_one_or_none()

