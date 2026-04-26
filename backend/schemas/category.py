from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class CategoryRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    color: str = "#6366f1"


class CategoryResponse(BaseModel):
    id: int
    name: str
    color: str
    is_system: bool
    model_config = ConfigDict(from_attributes=True)

