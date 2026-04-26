from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.category import Category


class CategoryRepository:
    async def list_visible(self, user_id: int, db: AsyncSession) -> list[Category]:
        res = await db.execute(
            select(Category).where((Category.user_id == None) | (Category.user_id == user_id)).order_by(
                Category.name.asc()
            )
        )
        return list(res.scalars().all())

    async def get_by_id(self, category_id: int, db: AsyncSession) -> Category | None:
        res = await db.execute(select(Category).where(Category.id == category_id))
        return res.scalar_one_or_none()

    async def create(self, category: Category, db: AsyncSession) -> Category:
        db.add(category)
        await db.flush()
        return category

    async def delete(self, category: Category, db: AsyncSession):
        await db.delete(category)

