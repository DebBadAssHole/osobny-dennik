from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from models.reminder import Reminder
from repositories.entry_repository import EntryRepository
from repositories.reminder_repository import ReminderRepository
from schemas.reminder import ReminderRequest, ReminderResponse
from services.validation_service import ValidationService


class ReminderService:
    def __init__(self):
        self.repo = ReminderRepository()
        self.entries = EntryRepository()
        self.validation = ValidationService()

    async def create_reminder(
        self, entry_id: int, req: ReminderRequest, user_id: int, db: AsyncSession
    ) -> Reminder:
        self.validation.validate_reminder_time(req.reminder_at)

        entry = await self.entries.get_by_id(entry_id, user_id, db)
        if not entry:
            raise HTTPException(status_code=404, detail="Záznam nebol nájdený.")

        reminder = Reminder(reminder_at=req.reminder_at, active=True, entry_id=entry_id)
        await self.repo.create(reminder, db)
        await db.commit()
        return reminder

    async def delete_reminder(self, reminder_id: int, user_id: int, db: AsyncSession):
        reminder = await self.repo.get_by_id(reminder_id, db)
        if not reminder or not reminder.entry:
            raise HTTPException(status_code=404, detail="Pripomienka nebola nájdená.")
        if reminder.entry.user_id != user_id:
            raise HTTPException(status_code=403, detail="Nemáte prístup k tejto pripomienke.")

        reminder.deactivate()
        await self.repo.delete(reminder, db)
        await db.commit()

    async def get_reminders_for_entry(
        self, entry_id: int, user_id: int, db: AsyncSession
    ) -> list[ReminderResponse]:
        entry = await self.entries.get_by_id(entry_id, user_id, db)
        if not entry:
            raise HTTPException(status_code=404, detail="Záznam nebol nájdený.")
        reminders = await self.repo.list_for_entry(entry_id, db)
        return [ReminderResponse.model_validate(r) for r in reminders]

    async def get_due_reminders(self, user_id: int, db: AsyncSession) -> list[ReminderResponse]:
        reminders = await self.repo.list_due_for_user(user_id, db)
        return [ReminderResponse.model_validate(r) for r in reminders]

