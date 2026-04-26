from __future__ import annotations

from typing import Optional, List

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from dependencies import get_current_user
from models.user import User
from schemas.entry import CreateEntryRequest, EntryResponse, UpdateEntryRequest
from services.entry_service import EntryService


router = APIRouter(prefix="/api/entries", tags=["entries"])
entry_service = EntryService()


@router.get("/", response_model=List[EntryResponse])
async def get_entries(
    category: Optional[str] = None,
    keyword: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await entry_service.find_all(current_user.id, category, keyword, db)


@router.post("/", response_model=EntryResponse, status_code=201)
async def create_entry(
    req: CreateEntryRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await entry_service.create_entry(req, current_user.id, db)


@router.get("/{entry_id}", response_model=EntryResponse)
async def get_entry(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await entry_service.find_by_id(entry_id, current_user.id, db)


@router.put("/{entry_id}", response_model=EntryResponse)
async def update_entry(
    entry_id: int,
    req: UpdateEntryRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await entry_service.update_entry(entry_id, req, current_user.id, db)


@router.delete("/{entry_id}", status_code=204)
async def delete_entry(
    entry_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await entry_service.delete_entry(entry_id, current_user.id, db)

