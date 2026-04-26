from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.template import Template


class TemplateRepository:
    async def list_visible(self, user_id: int, db: AsyncSession) -> list[Template]:
        res = await db.execute(
            select(Template).where((Template.is_system == True) | (Template.user_id == user_id)).order_by(
                Template.name.asc()
            )
        )
        return list(res.scalars().all())

    async def get_by_id(self, template_id: int, db: AsyncSession) -> Template | None:
        res = await db.execute(select(Template).where(Template.id == template_id))
        return res.scalar_one_or_none()

    async def create(self, template: Template, db: AsyncSession) -> Template:
        db.add(template)
        await db.flush()
        return template

    async def delete(self, template: Template, db: AsyncSession):
        await db.delete(template)

