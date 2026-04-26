from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from dependencies import get_current_user
from models.user import User
from schemas.category import CategoryRequest, CategoryResponse
from services.category_service import CategoryService


router = APIRouter(prefix="/api/categories", tags=["categories"])
category_service = CategoryService()


@router.get("/", response_model=List[CategoryResponse])
async def list_categories(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    return await category_service.list_categories(current_user.id, db)


@router.post("/", response_model=CategoryResponse, status_code=201)
async def create_category(
    req: CategoryRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await category_service.create_category(req, current_user.id, db)


@router.delete("/{category_id}", status_code=204)
async def delete_category(
    category_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await category_service.delete_category(category_id, current_user.id, db)

