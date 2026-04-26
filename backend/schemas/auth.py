from __future__ import annotations

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    # bcrypt limit is 72 bytes; enforce to avoid runtime hashing errors
    password: str = Field(min_length=6, max_length=72)
    confirm_password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    user_id: int
    email: str
    token: str

