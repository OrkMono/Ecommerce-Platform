# routers/products.py
# Product and Category CRUD endpoints.
# Data flow: Client → GET /products → Query DB → Return JSON list of products

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy import or_, asc, desc, func
from typing import List, Optional

from app.database import get_db
from app.models.product import Product, Category
from app.models.review import ProductReview
from app.models.user import User
from app.schemas.product import (
    ProductCreate,
    ProductUpdate,
    ProductResponse,
    CategoryResponse,
    ProductReviewCreate,
    ProductReviewResponse,
)
from app.utils.jwt_handler import require_admin, get_current_user

router = APIRouter(tags=["Products"])


def _refresh_product_rating(db: Session, product_id: int):
    avg_rating, total_reviews = (
        db.query(func.avg(ProductReview.rating), func.count(ProductReview.id))
        .filter(ProductReview.product_id == product_id)
        .first()
    )

    product = db.query(Product).filter(Product.id == product_id).first()
    if product:
        product.rating = round(float(avg_rating or 0), 1)
        product.total_reviews = int(total_reviews or 0)


# ─── GET /categories ──────────────────────────────────────────────────────────
# Response: [{ "id": 1, "name": "Electronics", "slug": "electronics" }, ...]
@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    return db.query(Category).all()


# ─── GET /products ────────────────────────────────────────────────────────────
# Supports optional query params: ?search=laptop&category_id=1&skip=0&limit=20
# Response: [{ "id": 1, "name": "Laptop", "price": 999.99, ... }, ...]
@router.get("/products", response_model=List[ProductResponse])
def get_products(
    response: Response,
    search: Optional[str] = Query(None, description="Search by product name"),
    category_id: Optional[int] = Query(None),
    category_slug: Optional[str] = Query(None, description="Filter by category slug"),
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    min_rating: Optional[float] = Query(None, ge=0, le=5),
    in_stock_only: bool = Query(False, description="Return only products with stock > 0"),
    sort_by: str = Query("created_at", description="Sort field: created_at, price, rating, name, total_reviews"),
    sort_order: str = Query("desc", description="Sort order: asc or desc"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Product)

    # Filter by search keyword (case-insensitive) across product + category text
    if search:
        query = query.outerjoin(Category).filter(
            or_(
                Product.name.ilike(f"%{search}%"),
                Product.description.ilike(f"%{search}%"),
                Category.name.ilike(f"%{search}%"),
            )
        )

    # Filter by category
    if category_id:
        query = query.filter(Product.category_id == category_id)

    if category_slug:
        query = query.join(Category).filter(Category.slug == category_slug)

    if min_price is not None:
        query = query.filter(Product.price >= min_price)

    if max_price is not None:
        query = query.filter(Product.price <= max_price)

    if min_rating is not None:
        query = query.filter(Product.rating >= min_rating)

    if in_stock_only:
        query = query.filter(Product.stock > 0)

    sort_columns = {
        "created_at": Product.created_at,
        "price": Product.price,
        "rating": Product.rating,
        "name": Product.name,
        "total_reviews": Product.total_reviews,
    }
    sort_column = sort_columns.get(sort_by, Product.created_at)
    order_fn = asc if sort_order.lower() == "asc" else desc
    query = query.order_by(order_fn(sort_column))

    total_count = query.order_by(None).count()
    response.headers["X-Total-Count"] = str(total_count)

    return query.offset(skip).limit(limit).all()


# ─── GET /products/{id} ───────────────────────────────────────────────────────
# Response: { "id": 1, "name": "Laptop Pro", "price": 999.99, "category": {...}, ... }
@router.get("/products/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


# ─── POST /products  (Admin only) ─────────────────────────────────────────────
# Request Body: { "name": "New Phone", "price": 599.99, "stock": 50, "category_id": 1 }
# Response: { "id": 42, "name": "New Phone", ... }
@router.post("/products", response_model=ProductResponse, status_code=201)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),   # Only admins can create products
):
    product = Product(**payload.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


# ─── PUT /products/{id}  (Admin only) ─────────────────────────────────────────
@router.put("/products/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    # Update only the fields that were provided (partial update)
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return product


# ─── DELETE /products/{id}  (Admin only) ──────────────────────────────────────
@router.delete("/products/{product_id}", status_code=204)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(product)
    db.commit()


@router.get("/products/{product_id}/reviews", response_model=List[ProductReviewResponse])
def get_product_reviews(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    reviews = (
        db.query(ProductReview)
        .filter(ProductReview.product_id == product_id)
        .order_by(ProductReview.created_at.desc())
        .all()
    )

    return [
        ProductReviewResponse(
            id=r.id,
            user_id=r.user_id,
            user_name=r.user.full_name,
            rating=r.rating,
            comment=r.comment,
            created_at=r.created_at,
        )
        for r in reviews
    ]


@router.post("/products/{product_id}/reviews", response_model=ProductReviewResponse)
def create_or_update_review(
    product_id: int,
    payload: ProductReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if payload.rating < 1 or payload.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")

    comment = payload.comment.strip() if payload.comment else None

    review = (
        db.query(ProductReview)
        .filter(
            ProductReview.product_id == product_id,
            ProductReview.user_id == current_user.id,
        )
        .first()
    )

    if review:
        review.rating = payload.rating
        review.comment = comment
    else:
        review = ProductReview(
            product_id=product_id,
            user_id=current_user.id,
            rating=payload.rating,
            comment=comment,
        )
        db.add(review)

    db.flush()
    _refresh_product_rating(db, product_id)
    db.commit()
    db.refresh(review)

    return ProductReviewResponse(
        id=review.id,
        user_id=review.user_id,
        user_name=current_user.full_name,
        rating=review.rating,
        comment=review.comment,
        created_at=review.created_at,
    )
