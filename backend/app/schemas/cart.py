# schemas/cart.py
# Pydantic schemas for Cart operations.

from pydantic import BaseModel
from typing import List
from app.schemas.product import ProductResponse


class CartAddRequest(BaseModel):
    """POST /cart/add — Add a product to the cart."""
    product_id: int
    quantity: int = 1


class CartItemResponse(BaseModel):
    """Single item in the cart response."""
    id: int
    product: ProductResponse
    quantity: int

    class Config:
        from_attributes = True


class CartResponse(BaseModel):
    """Full cart response: list of items + total price."""
    items: List[CartItemResponse]
    total_price: float
    item_count: int
