from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from dependencies import create_access_token
from models.user import User
from repositories.user_repository import UserRepository
from schemas.auth import AuthResponse, LoginRequest, RegisterRequest
from services.validation_service import ValidationService


class AuthService:
    def __init__(self):
        self.users = UserRepository()
        self.validation = ValidationService()

    async def register(self, req: RegisterRequest, db: AsyncSession) -> AuthResponse:
        self.validation.validate_register(req)

        existing = await self.users.get_by_email(req.email, db)
        if existing:
            raise HTTPException(status_code=400, detail="Tento e-mail je už zaregistrovaný.")

        try:
            password_hash = User.hash_password(req.password)
        except ValueError:
            raise HTTPException(status_code=400, detail="Heslo je príliš dlhé (max 72 znakov).")

        user = User(email=req.email, password_hash=password_hash)
        await self.users.create(user, db)
        await db.commit()

        token = create_access_token(user_id=user.id, email=user.email)
        return AuthResponse(user_id=user.id, email=user.email, token=token)

    async def login(self, req: LoginRequest, db: AsyncSession) -> AuthResponse:
        user = await self.users.get_by_email(req.email, db)
        if not user or not user.verify_password(req.password):
            raise HTTPException(status_code=401, detail="Nesprávny e-mail alebo heslo.")

        token = create_access_token(user_id=user.id, email=user.email)
        return AuthResponse(user_id=user.id, email=user.email, token=token)

    async def logout(self, _user_id: int, _db: AsyncSession):
        # Stateless JWT: nothing to invalidate here.
        return

