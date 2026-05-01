# routers/admin.py
# Admin-only endpoints for managing users and orders.

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Category, Product
from app.models.review import ProductReview
from app.schemas.admin import (
    AdminUsersListResponse,
    AdminUserResponse,
    AdminUserUpdate,
    AdminOrdersListResponse,
    AdminOrderResponse,
    AdminOrderStatusUpdate,
    AdminCategoryResponse,
    AdminCategoryCreate,
    AdminCategoryUpdate,
    AdminCategoriesListResponse,
    AdminReviewResponse,
    AdminReviewsListResponse,
)
from app.utils.jwt_handler import require_admin

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/users", response_model=AdminUsersListResponse)
def get_users(
    search: str | None = Query(None, description="Search by name/email"),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    query = db.query(User)

    if search:
        like = f"%{search}%"
        query = query.filter((User.full_name.ilike(like)) | (User.email.ilike(like)))

    users = query.order_by(User.created_at.desc()).all()
    return AdminUsersListResponse(
        users=[AdminUserResponse.model_validate(u) for u in users],
        total_count=len(users),
    )


@router.patch("/users/{user_id}", response_model=AdminUserResponse)
def update_user(
    user_id: int,
    payload: AdminUserUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if payload.is_admin is not None:
        if user.id == current_admin.id and payload.is_admin is False:
            raise HTTPException(status_code=400, detail="You cannot remove your own admin role")
        user.is_admin = payload.is_admin

    if payload.is_active is not None:
        if user.id == current_admin.id and payload.is_active is False:
            raise HTTPException(status_code=400, detail="You cannot deactivate your own account")
        user.is_active = payload.is_active

    db.commit()
    db.refresh(user)
    return AdminUserResponse.model_validate(user)


@router.get("/orders", response_model=AdminOrdersListResponse)
def get_all_orders(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    orders = db.query(Order).order_by(Order.created_at.desc()).all()

    return AdminOrdersListResponse(
        orders=[
            AdminOrderResponse(
                id=o.id,
                user_id=o.user_id,
                user_name=o.user.full_name,
                user_email=o.user.email,
                total_price=o.total_price,
                status=o.status,
                shipping_address=o.shipping_address,
                created_at=o.created_at,
            )
            for o in orders
        ],
        total_count=len(orders),
    )


@router.patch("/orders/{order_id}/status", response_model=AdminOrderResponse)
def update_order_status(
    order_id: int,
    payload: AdminOrderStatusUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Guard: delivered orders are final — no status changes allowed
    if order.status == OrderStatus.DELIVERED and payload.status != OrderStatus.DELIVERED:
        raise HTTPException(status_code=400, detail="Delivered orders cannot change status")

    # Guard: already-cancelled orders cannot be changed
    if order.status == OrderStatus.CANCELLED and payload.status != OrderStatus.CANCELLED:
        raise HTTPException(status_code=400, detail="Cancelled orders cannot change status")

    # Restore stock when cancelling (only if not yet delivered)
    if payload.status == OrderStatus.CANCELLED and order.status != OrderStatus.CANCELLED:
        for item in order.items:
            if item.product:
                item.product.stock += item.quantity

    order.status = payload.status
    db.commit()
    db.refresh(order)

    return AdminOrderResponse(
        id=order.id,
        user_id=order.user_id,
        user_name=order.user.full_name,
        user_email=order.user.email,
        total_price=order.total_price,
        status=order.status,
        shipping_address=order.shipping_address,
        created_at=order.created_at,
    )


@router.delete("/orders/{order_id}", status_code=204)
def delete_order(
    order_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    """Delete an order and all its associated order items."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Restore stock unless the order was already delivered (goods were received)
    if order.status != OrderStatus.DELIVERED:
        items = db.query(OrderItem).filter(OrderItem.order_id == order_id).all()
        for item in items:
            if item.product:
                item.product.stock += item.quantity

    # Delete order items first (foreign key constraint)
    db.query(OrderItem).filter(OrderItem.order_id == order_id).delete()

    # Delete the order
    db.delete(order)
    db.commit()
    
    return None


@router.get("/categories", response_model=AdminCategoriesListResponse)
def get_categories_admin(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    categories = db.query(Category).order_by(Category.name.asc()).all()
    return AdminCategoriesListResponse(
        categories=[AdminCategoryResponse.model_validate(c) for c in categories],
        total_count=len(categories),
    )


@router.post("/categories", response_model=AdminCategoryResponse, status_code=201)
def create_category_admin(
    payload: AdminCategoryCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    name = payload.name.strip()
    slug = payload.slug.strip().lower()
    if not name or not slug:
        raise HTTPException(status_code=400, detail="Name and slug are required")

    existing_name = db.query(Category).filter(Category.name == name).first()
    if existing_name:
        raise HTTPException(status_code=400, detail="Category name already exists")

    existing_slug = db.query(Category).filter(Category.slug == slug).first()
    if existing_slug:
        raise HTTPException(status_code=400, detail="Category slug already exists")

    category = Category(name=name, slug=slug, description=payload.description)
    db.add(category)
    db.commit()
    db.refresh(category)
    return AdminCategoryResponse.model_validate(category)


@router.put("/categories/{category_id}", response_model=AdminCategoryResponse)
def update_category_admin(
    category_id: int,
    payload: AdminCategoryUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    if payload.name is not None:
        next_name = payload.name.strip()
        if not next_name:
            raise HTTPException(status_code=400, detail="Category name cannot be empty")
        duplicate = db.query(Category).filter(Category.name == next_name, Category.id != category_id).first()
        if duplicate:
            raise HTTPException(status_code=400, detail="Category name already exists")
        category.name = next_name

    if payload.slug is not None:
        next_slug = payload.slug.strip().lower()
        if not next_slug:
            raise HTTPException(status_code=400, detail="Category slug cannot be empty")
        duplicate = db.query(Category).filter(Category.slug == next_slug, Category.id != category_id).first()
        if duplicate:
            raise HTTPException(status_code=400, detail="Category slug already exists")
        category.slug = next_slug

    if payload.description is not None:
        category.description = payload.description

    db.commit()
    db.refresh(category)
    return AdminCategoryResponse.model_validate(category)


@router.delete("/categories/{category_id}", status_code=204)
def delete_category_admin(
    category_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    # Keep products, but detach them from deleted category.
    db.query(Product).filter(Product.category_id == category_id).update({Product.category_id: None})
    db.delete(category)
    db.commit()


@router.get("/reviews", response_model=AdminReviewsListResponse)
def get_reviews_admin(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    reviews = (
        db.query(ProductReview)
        .order_by(ProductReview.created_at.desc())
        .all()
    )
    return AdminReviewsListResponse(
        reviews=[
            AdminReviewResponse(
                id=r.id,
                product_id=r.product_id,
                product_name=r.product.name,
                user_id=r.user_id,
                user_name=r.user.full_name,
                rating=r.rating,
                comment=r.comment,
                created_at=r.created_at,
            )
            for r in reviews
        ],
        total_count=len(reviews),
    )


@router.delete("/reviews/{review_id}", status_code=204)
def delete_review_admin(
    review_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    review = db.query(ProductReview).filter(ProductReview.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    product_id = review.product_id
    db.delete(review)
    db.flush()

    # Recalculate product rating after moderation delete.
    product_reviews = db.query(ProductReview).filter(ProductReview.product_id == product_id).all()
    product = db.query(Product).filter(Product.id == product_id).first()
    if product:
        if not product_reviews:
            product.rating = 0
            product.total_reviews = 0
        else:
            total = sum(r.rating for r in product_reviews)
            product.total_reviews = len(product_reviews)
            product.rating = round(total / len(product_reviews), 1)

    db.commit()
