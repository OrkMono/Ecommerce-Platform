# schemas/product.py
# Pydantic schemas for Products and Categories.

from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class CategoryResponse(BaseModel):
    id: int
    name: str
    slug: str

    class Config:
        from_attributes = True


# --- Product Schemas ---

class ProductCreate(BaseModel):
    """Used by admin: POST /products"""
    name: str
    description: Optional[str] = None
    price: float
    image_url: Optional[str] = None
    stock: int = 0
    category_id: Optional[int] = None


class ProductUpdate(BaseModel):
    """Used by admin: PUT /products/{id} — all fields optional"""
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    image_url: Optional[str] = None
    stock: Optional[int] = None
    category_id: Optional[int] = None


class ProductResponse(BaseModel):
    """Returned when fetching product(s)."""
    id: int
    name: str
    description: Optional[str]
    price: float
    image_url: Optional[str]
    stock: int
    rating: float
    total_reviews: int
    category: Optional[CategoryResponse]
    created_at: datetime

    class Config:
        from_attributes = True


class ProductReviewCreate(BaseModel):
    rating: int
    comment: Optional[str] = None


class ProductReviewResponse(BaseModel):
    id: int
    user_id: int
    user_name: str
    rating: int
    comment: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
