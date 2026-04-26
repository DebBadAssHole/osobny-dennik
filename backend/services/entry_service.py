from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from models.entry import Entry
from repositories.entry_repository import EntryRepository
from schemas.entry import CreateEntryRequest, EntryResponse, ReminderResponse, UpdateEntryRequest
from services.category_service import CategoryService
from services.validation_service import ValidationService


class EntryService:
    def __init__(self):
        self.repo = EntryRepository()
        self.validation = ValidationService()
        self.categories = CategoryService()

    async def create_entry(self, req: CreateEntryRequest, user_id: int, db: AsyncSession) -> EntryResponse:
        self.validation.validate_entry_request(req)
        category = None
        if req.category_id is not None:
            category = await self.categories.verify_category(req.category_id, user_id, db)

        entry = Entry(
            title=req.title.strip(),
            content=req.content,
            user_id=user_id,
            category_id=category.id if category else None,
            template_id=req.template_id,
        )
        await self.repo.create(entry, db)
        await db.commit()
        entry = await self.repo.get_by_id(entry.id, user_id, db)
        assert entry is not None
        return self.map_to_response(entry)

    async def find_by_id(self, entry_id: int, user_id: int, db: AsyncSession) -> EntryResponse:
        entry = await self.repo.get_by_id(entry_id, user_id, db)
        if not entry:
            raise HTTPException(status_code=404, detail="Záznam nebol nájdený.")
        return self.map_to_response(entry)

    async def update_entry(self, entry_id: int, req: UpdateEntryRequest, user_id: int, db: AsyncSession) -> EntryResponse:
        entry = await self.repo.get_by_id(entry_id, user_id, db)
        if not entry:
            raise HTTPException(status_code=404, detail="Záznam nebol nájdený.")

        self.validation.validate_entry_request(req)
        category = None
        if req.category_id is not None:
            category = await self.categories.verify_category(req.category_id, user_id, db)

        entry.update_content(req.title.strip(), req.content)
        entry.assign_category(category)
        await db.commit()

        refreshed = await self.repo.get_by_id(entry_id, user_id, db)
        assert refreshed is not None
        return self.map_to_response(refreshed)

    async def delete_entry(self, entry_id: int, user_id: int, db: AsyncSession):
        entry = await self.repo.get_by_id(entry_id, user_id, db)
        if not entry:
            raise HTTPException(status_code=404, detail="Záznam nebol nájdený.")
        await self.repo.delete(entry, db)
        await db.commit()

    async def find_all(
        self, user_id: int, category: str | None, keyword: str | None, db: AsyncSession
    ) -> list[EntryResponse]:
        entries = await self.repo.list(user_id=user_id, category=category, keyword=keyword, db=db)
        return [self.map_to_response(e) for e in entries]

    def map_to_response(self, entry: Entry) -> EntryResponse:
        return EntryResponse(
            id=entry.id,
            title=entry.title,
            content=entry.content,
            created_at=entry.created_at,
            updated_at=entry.updated_at,
            category_id=entry.category_id,
            category_name=entry.category.name if entry.category else None,
            template_id=entry.template_id,
            reminders=[ReminderResponse.model_validate(r) for r in (entry.reminders or [])],
        )

