from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class CreateEntryRequest(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    content: str = Field(min_length=1)
    category_id: Optional[int] = None
    template_id: Optional[int] = None


class UpdateEntryRequest(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    content: str = Field(min_length=1)
    category_id: Optional[int] = None


class ReminderResponse(BaseModel):
    id: int
    reminder_at: datetime
    active: bool
    model_config = ConfigDict(from_attributes=True)


class EntryResponse(BaseModel):
    id: int
    title: str
    content: str
    created_at: datetime
    updated_at: datetime
    category_id: Optional[int]
    category_name: Optional[str]
    template_id: Optional[int]
    reminders: List[ReminderResponse] = []
    model_config = ConfigDict(from_attributes=True)

