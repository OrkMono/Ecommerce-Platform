# models/cart.py
# SQLAlchemy ORM model for the `cart_items` table.
# Each row represents one product in a user's cart.

from sqlalchemy import Column, Integer, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class CartItem(Base):
    __tablename__ = "cart_items"

    id = Column(Integer, primary_key=True, index=True)

    # Which user owns this cart item
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Which product is in the cart
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)

    quantity = Column(Integer, default=1, nullable=False)
    added_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships — gives us access to user.cart_items[0].product.name etc.
    user = relationship("User", back_populates="cart_items")
    product = relationship("Product", back_populates="cart_items")
