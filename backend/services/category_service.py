from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from models.category import Category
from repositories.category_repository import CategoryRepository
from schemas.category import CategoryRequest, CategoryResponse


class CategoryService:
    def __init__(self):
        self.repo = CategoryRepository()

    async def list_categories(self, user_id: int, db: AsyncSession) -> list[CategoryResponse]:
        cats = await self.repo.list_visible(user_id, db)
        return [
            CategoryResponse(
                id=c.id,
                name=c.name,
                color=c.color,
                is_system=c.user_id is None,
            )
            for c in cats
        ]

    async def create_category(self, req: CategoryRequest, user_id: int, db: AsyncSession) -> CategoryResponse:
        if not req.name.strip():
            raise HTTPException(status_code=400, detail="Zadajte názov kategórie.")

        cat = Category(name=req.name.strip(), color=req.color, user_id=user_id)
        await self.repo.create(cat, db)
        await db.commit()
        return CategoryResponse(id=cat.id, name=cat.name, color=cat.color, is_system=False)

    async def delete_category(self, category_id: int, user_id: int, db: AsyncSession):
        cat = await self.repo.get_by_id(category_id, db)
        if not cat:
            raise HTTPException(status_code=404, detail="Kategória nebola nájdená.")
        if cat.user_id is None:
            raise HTTPException(status_code=400, detail="Systémové kategórie nie je možné vymazať.")
        if cat.user_id != user_id:
            raise HTTPException(status_code=403, detail="Nemáte prístup k tejto kategórii.")
        await self.repo.delete(cat, db)
        await db.commit()

    async def verify_category(self, category_id: int, user_id: int, db: AsyncSession) -> Category | None:
        if category_id is None:
            return None
        cat = await self.repo.get_by_id(category_id, db)
        if not cat:
            raise HTTPException(status_code=400, detail="Vyberte kategóriu záznamu.")
        if cat.user_id is not None and cat.user_id != user_id:
            raise HTTPException(status_code=403, detail="Nemáte prístup k tejto kategórii.")
        return cat

