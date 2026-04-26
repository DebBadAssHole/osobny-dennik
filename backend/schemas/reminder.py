from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ReminderRequest(BaseModel):
    reminder_at: datetime


class ReminderResponse(BaseModel):
    id: int
    reminder_at: datetime
    active: bool
    model_config = ConfigDict(from_attributes=True)

