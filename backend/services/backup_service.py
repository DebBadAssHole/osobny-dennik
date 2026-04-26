from __future__ import annotations

import json
import os
from datetime import datetime
from pathlib import Path

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from models.backup import Backup
from models.category import Category
from models.entry import Entry
from models.reminder import Reminder
from models.template import Template
from repositories.backup_repository import BackupRepository


class BackupService:
    def __init__(self):
        self.repo = BackupRepository()

    async def backup(self, user_id: int, db: AsyncSession) -> dict:
        # Collect user-owned categories + templates, and all entries+reminders.
        cats = (
            await db.execute(select(Category).where(Category.user_id == user_id).order_by(Category.id.asc()))
        ).scalars().all()
        templates = (
            await db.execute(select(Template).where(Template.user_id == user_id).order_by(Template.id.asc()))
        ).scalars().all()
        entries = (
            await db.execute(
                select(Entry)
                .where(Entry.user_id == user_id)
                .options(selectinload(Entry.reminders))
                .order_by(Entry.id.asc())
            )
        ).scalars().all()

        payload = {
            "meta": {"created_at": datetime.utcnow().isoformat()},
            "data": {
                "categories": [
                    {"name": c.name, "color": c.color} for c in cats
                ],
                "templates": [
                    {"name": t.name, "content_template": t.content_template} for t in templates
                ],
                "entries": [
                    {
                        "title": e.title,
                        "content": e.content,
                        "created_at": e.created_at.isoformat(),
                        "updated_at": e.updated_at.isoformat(),
                        "category_name": None,  # resolved during restore by name (user-owned only)
                        "template_name": None,  # resolved during restore by name (user-owned only)
                        "reminders": [
                            {"reminder_at": r.reminder_at.isoformat(), "active": r.active} for r in (e.reminders or [])
                        ],
                    }
                    for e in entries
                ],
            },
        }

        # Save file
        backups_dir = Path("tmp_backups")
        backups_dir.mkdir(parents=True, exist_ok=True)
        ts = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        file_path = backups_dir / f"dennik_backup_{user_id}_{ts}.json"
        file_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

        backup = Backup(user_id=user_id, file_path=str(file_path))
        await self.repo.create(backup, db)
        await db.commit()

        return payload

    async def restore(self, user_id: int, backup_data: dict, db: AsyncSession):
        if not isinstance(backup_data, dict) or "data" not in backup_data:
            raise HTTPException(status_code=400, detail="Neplatný formát zálohy.")

        data = backup_data.get("data") or {}
        categories_in = data.get("categories") or []
        templates_in = data.get("templates") or []
        entries_in = data.get("entries") or []

        # Destructive restore: remove user's entries, reminders, user categories/templates.
        await db.execute(select(Entry).where(Entry.user_id == user_id))  # ensure table exists

        # Delete reminders via entries cascade (delete-orphan), but we do explicit for safety
        user_entries = (await db.execute(select(Entry).where(Entry.user_id == user_id))).scalars().all()
        for e in user_entries:
            await db.delete(e)

        user_categories = (await db.execute(select(Category).where(Category.user_id == user_id))).scalars().all()
        for c in user_categories:
            await db.delete(c)

        user_templates = (await db.execute(select(Template).where(Template.user_id == user_id))).scalars().all()
        for t in user_templates:
            await db.delete(t)

        await db.flush()

        # Recreate categories/templates
        created_categories: dict[str, Category] = {}
        for c in categories_in:
            if not c.get("name"):
                continue
            cat = Category(name=c["name"], color=c.get("color") or "#6366f1", user_id=user_id)
            db.add(cat)
            await db.flush()
            created_categories[cat.name] = cat

        created_templates: dict[str, Template] = {}
        for t in templates_in:
            if not t.get("name"):
                continue
            tpl = Template(
                name=t["name"],
                content_template=t.get("content_template") or "",
                is_system=False,
                user_id=user_id,
            )
            db.add(tpl)
            await db.flush()
            created_templates[tpl.name] = tpl

        # Recreate entries + reminders
        for e in entries_in:
            title = (e.get("title") or "").strip()
            content = e.get("content") or ""
            if not title or not content:
                continue

            cat_name = e.get("category_name")
            tpl_name = e.get("template_name")
            entry = Entry(
                title=title,
                content=content,
                user_id=user_id,
                category_id=created_categories.get(cat_name).id if cat_name in created_categories else None,
                template_id=created_templates.get(tpl_name).id if tpl_name in created_templates else None,
            )
            db.add(entry)
            await db.flush()

            for r in e.get("reminders") or []:
                ra = r.get("reminder_at")
                if not ra:
                    continue
                try:
                    reminder_at = datetime.fromisoformat(ra.replace("Z", "+00:00")).replace(tzinfo=None)
                except Exception:
                    continue
                db.add(Reminder(reminder_at=reminder_at, active=bool(r.get("active", True)), entry_id=entry.id))

        await db.commit()

