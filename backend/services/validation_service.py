from __future__ import annotations

from datetime import datetime

from fastapi import HTTPException

from schemas.auth import RegisterRequest
from schemas.entry import CreateEntryRequest, UpdateEntryRequest


class ValidationService:
    def validate_entry_request(self, request: CreateEntryRequest | UpdateEntryRequest):
        if not request.title or not request.title.strip():
            raise HTTPException(status_code=400, detail="Zadajte názov záznamu.")
        if len(request.title) > 100:
            raise HTTPException(status_code=400, detail="Názov záznamu je príliš dlhý (max 100 znakov).")
        if not request.content or not request.content.strip():
            raise HTTPException(status_code=400, detail="Obsah záznamu nesmie byť prázdny.")

    def validate_reminder_time(self, dt: datetime):
        if dt <= datetime.utcnow():
            raise HTTPException(status_code=400, detail="Zadajte platný budúci dátum.")

    def validate_register(self, req: RegisterRequest):
        if req.password != req.confirm_password:
            raise HTTPException(status_code=400, detail="Heslá sa nezhodujú.")
        if len(req.password) < 6:
            raise HTTPException(status_code=400, detail="Heslo musí mať aspoň 6 znakov.")
        # bcrypt has a hard 72-byte password limit
        pw_bytes = len(req.password.encode("utf-8"))
        if pw_bytes > 72:
            raise HTTPException(
                status_code=400,
                detail=f"Heslo je príliš dlhé (bcrypt limit 72 bajtov). Aktuálne: {pw_bytes} bajtov.",
            )

