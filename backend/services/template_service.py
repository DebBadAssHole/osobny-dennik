from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from models.template import Template
from repositories.template_repository import TemplateRepository
from schemas.entry import CreateEntryRequest
from schemas.template import TemplateRequest, TemplateResponse


class TemplateService:
    def __init__(self):
        self.repo = TemplateRepository()

    async def list_templates(self, user_id: int, db: AsyncSession) -> list[TemplateResponse]:
        templates = await self.repo.list_visible(user_id, db)
        return [TemplateResponse.model_validate(t) for t in templates]

    async def create_template(self, req: TemplateRequest, user_id: int, db: AsyncSession) -> TemplateResponse:
        tpl = Template(name=req.name.strip(), content_template=req.content_template, is_system=False, user_id=user_id)
        await self.repo.create(tpl, db)
        await db.commit()
        return TemplateResponse.model_validate(tpl)

    async def delete_template(self, template_id: int, user_id: int, db: AsyncSession):
        tpl = await self.repo.get_by_id(template_id, db)
        if not tpl:
            raise HTTPException(status_code=404, detail="Šablóna nebola nájdená.")
        if tpl.is_system:
            raise HTTPException(status_code=400, detail="Systémové šablóny nie je možné vymazať.")
        if tpl.user_id != user_id:
            raise HTTPException(status_code=403, detail="Nemáte prístup k tejto šablóne.")
        await self.repo.delete(tpl, db)
        await db.commit()

    async def apply_template(self, template_id: int, db: AsyncSession) -> CreateEntryRequest:
        tpl = await self.repo.get_by_id(template_id, db)
        if not tpl:
            raise HTTPException(status_code=404, detail="Šablóna nebola nájdená.")
        return CreateEntryRequest(title=tpl.name, content=tpl.content_template, template_id=tpl.id)

