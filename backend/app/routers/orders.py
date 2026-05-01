# routers/orders.py
# Order creation and history endpoints.
# Data flow: POST /orders → read user's cart → create Order + OrderItems → clear cart → return order

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pathlib import Path

from dotenv import dotenv_values

from app.database import get_db
from app.models.cart import CartItem
from app.models.order import Order, OrderItem
from app.models.user import User
from app.schemas.order import (
    OrderCreate,
    OrderResponse,
    OrderItemResponse,
    OrdersListResponse,
    StripeCheckoutSessionCreate,
    StripeCheckoutSessionResponse,
    StripePaymentConfirmRequest,
)
from app.config import settings
from app.utils.jwt_handler import get_current_user

router = APIRouter(prefix="/orders", tags=["Orders"])


def _get_stripe_secret_key() -> str:
    key = (settings.stripe_secret_key or "").strip()
    if key:
        return key

    env_path = Path(__file__).resolve().parents[2] / ".env"
    return (dotenv_values(env_path).get("STRIPE_SECRET_KEY") or "").strip()


def order_to_response(order: Order) -> OrderResponse:
    """Convert an Order ORM object to an OrderResponse schema."""
    items = [
        OrderItemResponse(
            product_id=item.product_id,
            product_name=item.product.name,          # Access via relationship
            quantity=item.quantity,
            unit_price=item.unit_price,
            subtotal=round(item.quantity * item.unit_price, 2)
        )
        for item in order.items
    ]
    return OrderResponse(
        id=order.id,
        total_price=order.total_price,
        status=order.status,
        shipping_address=order.shipping_address,
        items=items,
        created_at=order.created_at,
    )


def _create_order_from_cart(db: Session, current_user: User, shipping_address: str) -> Order:
    # 1. Fetch the user's cart
    cart_items = db.query(CartItem).filter(CartItem.user_id == current_user.id).all()
    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    # 2. Calculate total price
    total = sum(item.product.price * item.quantity for item in cart_items)

    # 3. Create the Order record
    order = Order(
        user_id=current_user.id,
        total_price=round(total, 2),
        shipping_address=shipping_address,
    )
    db.add(order)
    db.flush()

    # 4. Create OrderItems + update stock + clear cart
    for cart_item in cart_items:
        order_item = OrderItem(
            order_id=order.id,
            product_id=cart_item.product_id,
            quantity=cart_item.quantity,
            unit_price=cart_item.product.price,
        )
        db.add(order_item)
        cart_item.product.stock -= cart_item.quantity
        db.delete(cart_item)

    db.commit()
    db.refresh(order)
    return order


# ─── POST /orders ─────────────────────────────────────────────────────────────
# Request Body: { "shipping_address": "123 Main St, Springfield" }
# Response: Complete order object with all items
@router.post("", response_model=OrderResponse, status_code=201)
def create_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin accounts cannot place customer orders")

    order = _create_order_from_cart(db, current_user, payload.shipping_address)
    return order_to_response(order)


@router.post("/checkout-session", response_model=StripeCheckoutSessionResponse)
def create_checkout_session(
    payload: StripeCheckoutSessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin accounts cannot place customer orders")

    stripe_secret_key = _get_stripe_secret_key()
    if not stripe_secret_key:
        raise HTTPException(status_code=400, detail="Stripe is not configured on server")

    try:
        import stripe
    except Exception:
        raise HTTPException(status_code=500, detail="Stripe SDK not installed on server")

    cart_items = db.query(CartItem).filter(CartItem.user_id == current_user.id).all()
    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    stripe.api_key = stripe_secret_key

    line_items = []
    for item in cart_items:
        line_items.append(
            {
                "price_data": {
                    "currency": "usd",
                    "product_data": {
                        "name": item.product.name,
                    },
                    "unit_amount": int(round(item.product.price * 100)),
                },
                "quantity": item.quantity,
            }
        )

    # Flat shipping + estimated tax to match current UI totals
    subtotal = sum(item.product.price * item.quantity for item in cart_items)
    shipping = 0 if subtotal >= 50 else 5.99
    tax = subtotal * 0.08

    if shipping > 0:
        line_items.append(
            {
                "price_data": {
                    "currency": "usd",
                    "product_data": {"name": "Shipping"},
                    "unit_amount": int(round(shipping * 100)),
                },
                "quantity": 1,
            }
        )

    line_items.append(
        {
            "price_data": {
                "currency": "usd",
                "product_data": {"name": "Estimated Tax"},
                "unit_amount": int(round(tax * 100)),
            },
            "quantity": 1,
        }
    )

    session = stripe.checkout.Session.create(
        mode="payment",
        line_items=line_items,
        success_url=f"{settings.frontend_url}/checkout?paid=1&session_id={{CHECKOUT_SESSION_ID}}",
        cancel_url=f"{settings.frontend_url}/checkout?canceled=1",
        metadata={
            "user_id": str(current_user.id),
            "shipping_address": payload.shipping_address[:500],
        },
    )

    return StripeCheckoutSessionResponse(session_id=session.id, checkout_url=session.url)


@router.post("/confirm-payment", response_model=OrderResponse)
def confirm_paid_checkout(
    payload: StripePaymentConfirmRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin accounts cannot place customer orders")

    stripe_secret_key = _get_stripe_secret_key()
    if not stripe_secret_key:
        raise HTTPException(status_code=400, detail="Stripe is not configured on server")

    try:
        import stripe
    except Exception:
        raise HTTPException(status_code=500, detail="Stripe SDK not installed on server")

    stripe.api_key = stripe_secret_key
    session = stripe.checkout.Session.retrieve(payload.session_id)

    if session.payment_status != "paid":
        raise HTTPException(status_code=400, detail="Payment not completed")

    meta_user_id = (session.metadata or {}).get("user_id")
    if str(current_user.id) != str(meta_user_id):
        raise HTTPException(status_code=403, detail="Session does not belong to this user")

    shipping_address = (session.metadata or {}).get("shipping_address") or ""
    if not shipping_address:
        raise HTTPException(status_code=400, detail="Missing shipping address in payment session")

    order = _create_order_from_cart(db, current_user, shipping_address)
    return order_to_response(order)


# ─── GET /orders/user ─────────────────────────────────────────────────────────
# Returns all orders for the current logged-in user
@router.get("/user", response_model=OrdersListResponse)
def get_user_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    orders = (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return OrdersListResponse(
        orders=[order_to_response(o) for o in orders],
        total_count=len(orders)
    )


# ─── GET /orders/{order_id} ───────────────────────────────────────────────────
@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == current_user.id  # Secure: users can only see their own orders
    ).first()

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order_to_response(order)
