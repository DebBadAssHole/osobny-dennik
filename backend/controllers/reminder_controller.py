from __future__ import annotations

from typing import List

from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from dependencies import get_current_user
from models.user import User
from schemas.reminder import ReminderRequest, ReminderResponse
from services.notification_service import NotificationService
from services.reminder_service import ReminderService


router = APIRouter(prefix="/api", tags=["reminders"])
reminder_service = ReminderService()
notification_service = NotificationService()


@router.get("/entries/{entry_id}/reminders", response_model=List[ReminderResponse])
async def get_reminders(
    entry_id: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    return await reminder_service.get_reminders_for_entry(entry_id, current_user.id, db)


@router.post("/entries/{entry_id}/reminders", response_model=ReminderResponse, status_code=201)
async def create_reminder(
    entry_id: int,
    req: ReminderRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    reminder = await reminder_service.create_reminder(entry_id, req, current_user.id, db)
    background_tasks.add_task(notification_service.send_reminder_notification, reminder)
    return ReminderResponse.model_validate(reminder)


@router.delete("/reminders/{reminder_id}", status_code=204)
async def delete_reminder(
    reminder_id: int, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    await reminder_service.delete_reminder(reminder_id, current_user.id, db)


@router.get("/reminders/due", response_model=List[ReminderResponse])
async def get_due_reminders(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    return await reminder_service.get_due_reminders(current_user.id, db)

