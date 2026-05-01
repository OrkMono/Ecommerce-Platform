# models/user.py
# SQLAlchemy ORM model for the `users` table.

from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)

    # Store hashed password — NEVER store plain text passwords
    hashed_password = Column(String(255), nullable=False)

    is_admin = Column(Boolean, default=False)          # Admin flag for dashboard access
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships (back-references from other tables)
    orders = relationship("Order", back_populates="user")
    cart_items = relationship("CartItem", back_populates="user")
    reviews = relationship("ProductReview", back_populates="user", cascade="all, delete-orphan")
