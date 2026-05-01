# routers/cart.py
# Shopping cart endpoints — requires authentication.
# Data flow: Client (with JWT) → POST /cart/add → find/create CartItem → return updated cart

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.cart import CartItem
from app.models.product import Product
from app.models.user import User
from app.schemas.cart import CartAddRequest, CartResponse, CartItemResponse
from app.utils.jwt_handler import get_current_user

router = APIRouter(prefix="/cart", tags=["Cart"])


def build_cart_response(cart_items: list) -> CartResponse:
    """Helper: Convert list of CartItem ORM objects → CartResponse schema."""
    items = [CartItemResponse.model_validate(item) for item in cart_items]
    total = sum(item.product.price * item.quantity for item in cart_items)
    return CartResponse(
        items=items,
        total_price=round(total, 2),
        item_count=sum(item.quantity for item in cart_items)
    )


# ─── GET /cart ────────────────────────────────────────────────────────────────
# Response: { "items": [...], "total_price": 129.98, "item_count": 2 }
@router.get("", response_model=CartResponse)
def get_cart(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin accounts cannot use customer cart")
    items = db.query(CartItem).filter(CartItem.user_id == current_user.id).all()
    return build_cart_response(items)


# ─── POST /cart/add ───────────────────────────────────────────────────────────
# Request Body: { "product_id": 5, "quantity": 2 }
# Response: Updated cart object
@router.post("/add", response_model=CartResponse)
def add_to_cart(
    payload: CartAddRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin accounts cannot buy as customers")
    # Verify product exists and has stock
    product = db.query(Product).filter(Product.id == payload.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if product.stock < payload.quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")

    # If item already in cart, increase quantity; otherwise create new CartItem
    existing = db.query(CartItem).filter(
        CartItem.user_id == current_user.id,
        CartItem.product_id == payload.product_id
    ).first()

    if existing:
        existing.quantity += payload.quantity
    else:
        new_item = CartItem(
            user_id=current_user.id,
            product_id=payload.product_id,
            quantity=payload.quantity
        )
        db.add(new_item)

    db.commit()

    # Return fresh cart state
    all_items = db.query(CartItem).filter(CartItem.user_id == current_user.id).all()
    return build_cart_response(all_items)


# ─── DELETE /cart/{item_id} ───────────────────────────────────────────────────
@router.delete("/{item_id}", response_model=CartResponse)
def remove_from_cart(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin accounts cannot use customer cart")
    item = db.query(CartItem).filter(
        CartItem.id == item_id,
        CartItem.user_id == current_user.id  # Security: ensure it belongs to this user
    ).first()

    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    db.delete(item)
    db.commit()

    all_items = db.query(CartItem).filter(CartItem.user_id == current_user.id).all()
    return build_cart_response(all_items)
