from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class TemplateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    content_template: str = Field(min_length=1)


class TemplateResponse(BaseModel):
    id: int
    name: str
    content_template: str
    is_system: bool
    model_config = ConfigDict(from_attributes=True)

