# schemas/order.py
# Pydantic schemas for Orders.

from pydantic import BaseModel
from typing import List
from datetime import datetime
from app.models.order import OrderStatus


class OrderItemResponse(BaseModel):
    product_id: int
    product_name: str      # Denormalized for display convenience
    quantity: int
    unit_price: float
    subtotal: float        # quantity × unit_price (computed property)

    class Config:
        from_attributes = True


class OrderCreate(BaseModel):
    """POST /orders — Create new order from cart."""
    shipping_address: str


class StripeCheckoutSessionCreate(BaseModel):
    shipping_address: str


class StripeCheckoutSessionResponse(BaseModel):
    session_id: str
    checkout_url: str


class StripePaymentConfirmRequest(BaseModel):
    session_id: str


class OrderResponse(BaseModel):
    """Returned when viewing order history or confirmation."""
    id: int
    total_price: float
    status: OrderStatus
    shipping_address: str
    items: List[OrderItemResponse]
    created_at: datetime

    class Config:
        from_attributes = True


class OrdersListResponse(BaseModel):
    orders: List[OrderResponse]
    total_count: int
