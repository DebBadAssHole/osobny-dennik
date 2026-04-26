from __future__ import annotations

import json
from datetime import datetime

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from dependencies import get_current_user
from models.user import User
from services.backup_service import BackupService


router = APIRouter(prefix="/api/backup", tags=["backup"])
backup_service = BackupService()


@router.post("/export")
async def export_backup(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await backup_service.backup(current_user.id, db)
    filename = f"dennik_backup_{datetime.utcnow().strftime('%Y-%m-%d')}.json"
    return Response(
        content=json.dumps(data, ensure_ascii=False, indent=2, default=str),
        media_type="application/json",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.post("/import")
async def import_backup(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    content = await file.read()
    data = json.loads(content)
    await backup_service.restore(current_user.id, data, db)
    return {"message": "Dáta boli úspešne obnovené."}

