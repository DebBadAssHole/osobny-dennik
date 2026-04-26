from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict


class BackupMeta(BaseModel):
    created_at: datetime


class BackupData(BaseModel):
    categories: List[Dict[str, Any]]
    templates: List[Dict[str, Any]]
    entries: List[Dict[str, Any]]


class BackupResponse(BaseModel):
    meta: BackupMeta
    data: BackupData
    model_config = ConfigDict(from_attributes=True)

