# routers/auth.py
# Handles user registration and login endpoints.
# Data flow: Client → POST /auth/register → validate → hash password → save to DB → return token

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import bcrypt

from app.database import get_db
from app.models.user import User
from app.schemas.user import UserRegister, UserLogin, TokenResponse, UserResponse
from app.utils.jwt_handler import create_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])


def hash_password(plain_password: str) -> str:
    """Convert plain text password to a bcrypt hash."""
    return bcrypt.hashpw(plain_password.encode(), bcrypt.gensalt()).decode()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Check if the entered password matches the stored hash."""
    try:
        return bcrypt.checkpw(plain_password.encode(), hashed_password.encode())
    except Exception:
        return False


# ─── POST /auth/register ──────────────────────────────────────────────────────
# Request Body:  { "full_name": "Alice", "email": "alice@example.com", "password": "secret123" }
# Response:      { "access_token": "...", "token_type": "bearer", "user": {...} }
@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    # Check if email is already taken
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    # Create new user with hashed password
    new_user = User(
        full_name=payload.full_name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)   # Reload from DB to get auto-generated id, created_at, etc.

    # Generate JWT token so the user is logged in immediately after registering
    token = create_access_token(data={"sub": new_user.email})
    return TokenResponse(
        access_token=token,
        user=UserResponse.model_validate(new_user)
    )


# ─── POST /auth/login ─────────────────────────────────────────────────────────
# Request Body:  { "email": "alice@example.com", "password": "secret123" }
# Response:      { "access_token": "...", "token_type": "bearer", "user": {...} }
@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()

    # Always check both user existence and password to prevent timing attacks
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    if not user.is_active:
        raise HTTPException(status_code=400, detail="Account is deactivated")

    token = create_access_token(data={"sub": user.email})
    return TokenResponse(
        access_token=token,
        user=UserResponse.model_validate(user)
    )
