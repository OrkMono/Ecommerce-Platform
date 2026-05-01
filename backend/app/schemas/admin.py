# schemas/admin.py
# Pydantic schemas for admin-only management endpoints.

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

from app.models.order import OrderStatus


class AdminUserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    is_admin: bool
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class AdminUserUpdate(BaseModel):
    is_admin: Optional[bool] = None
    is_active: Optional[bool] = None


class AdminUsersListResponse(BaseModel):
    users: List[AdminUserResponse]
    total_count: int


class AdminOrderResponse(BaseModel):
    id: int
    user_id: int
    user_name: str
    user_email: str
    total_price: float
    status: OrderStatus
    shipping_address: str
    created_at: datetime


class AdminOrdersListResponse(BaseModel):
    orders: List[AdminOrderResponse]
    total_count: int


class AdminOrderStatusUpdate(BaseModel):
    status: OrderStatus


class AdminCategoryResponse(BaseModel):
    id: int
    name: str
    slug: str
    description: str | None = None

    class Config:
        from_attributes = True


class AdminCategoryCreate(BaseModel):
    name: str
    slug: str
    description: str | None = None


class AdminCategoryUpdate(BaseModel):
    name: str | None = None
    slug: str | None = None
    description: str | None = None


class AdminCategoriesListResponse(BaseModel):
    categories: List[AdminCategoryResponse]
    total_count: int


class AdminReviewResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    user_id: int
    user_name: str
    rating: int
    comment: str | None = None
    created_at: datetime


class AdminReviewsListResponse(BaseModel):
    reviews: List[AdminReviewResponse]
    total_count: int
