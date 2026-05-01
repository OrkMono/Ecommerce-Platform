# schemas/user.py
# Pydantic schemas define the shape of request/response JSON bodies.
# They are SEPARATE from SQLAlchemy models — models talk to DB, schemas talk to the API.

from pydantic import BaseModel
from datetime import datetime


# --- Request Schemas (data coming IN from client) ---

class UserRegister(BaseModel):
    """Schema for POST /auth/register"""
    full_name: str
    email: str
    password: str


class UserLogin(BaseModel):
    """Schema for POST /auth/login"""
    email: str
    password: str


# --- Response Schemas (data going OUT to client) ---

class UserResponse(BaseModel):
    """Returned after login/register or when fetching user profile."""
    id: int
    full_name: str
    email: str
    is_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True   # Allows converting SQLAlchemy model → Pydantic schema


class TokenResponse(BaseModel):
    """Returned after successful login."""
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
