from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from dependencies import get_current_user
from models.user import User
from schemas.entry import CreateEntryRequest
from schemas.template import TemplateRequest, TemplateResponse
from services.template_service import TemplateService


router = APIRouter(prefix="/api/templates", tags=["templates"])
template_service = TemplateService()


@router.get("/", response_model=List[TemplateResponse])
async def list_templates(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    return await template_service.list_templates(current_user.id, db)


@router.post("/", response_model=TemplateResponse, status_code=201)
async def create_template(
    req: TemplateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await template_service.create_template(req, current_user.id, db)


@router.delete("/{template_id}", status_code=204)
async def delete_template(
    template_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await template_service.delete_template(template_id, current_user.id, db)


@router.get("/{template_id}/apply", response_model=CreateEntryRequest)
async def apply_template(template_id: int, db: AsyncSession = Depends(get_db)):
    return await template_service.apply_template(template_id, db)

