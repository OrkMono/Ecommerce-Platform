"""
regenerate_reviews.py

Clears existing reviews and generates fresh reviews for every product using
many synthetic customer accounts.

Usage:
    .\\venv\\Scripts\\python.exe regenerate_reviews.py
    .\\venv\\Scripts\\python.exe regenerate_reviews.py --users 250 --min-reviews 10 --max-reviews 30
"""

import argparse
import os
import random
import sys
from typing import List

import bcrypt as _bcrypt

# Ensure local app package imports work when running from backend/
sys.path.insert(0, os.path.dirname(__file__))

from app.database import Base, SessionLocal, engine
from app.models import cart, order, review  # noqa: F401
from app.models.product import Product
from app.models.review import ProductReview
from app.models.user import User

REVIEWER_EMAIL_DOMAIN = "review.seed"
PASSWORD = "Reviewer@123"

FIRST_NAMES = [
    "Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Avery", "Parker", "Quinn", "Cameron",
    "Blake", "Rowan", "Hayden", "Skyler", "Reese", "Dakota", "Drew", "Jamie", "Kendall", "Logan",
]

LAST_NAMES = [
    "Smith", "Johnson", "Lee", "Brown", "Davis", "Miller", "Wilson", "Moore", "Clark", "Hall",
    "Young", "Allen", "King", "Scott", "Green", "Baker", "Adams", "Nelson", "Carter", "Mitchell",
]

COMMENT_TEMPLATES = {
    5: [
        "Excellent quality. Works exactly as expected.",
        "Very impressed. Great value for money.",
        "Perfect purchase. Highly recommended.",
        "Outstanding product. I would buy this again.",
        "Top quality and fast delivery. Five stars.",
    ],
    4: [
        "Good product overall and easy to use.",
        "Solid quality. Happy with this purchase.",
        "Works well with minor room for improvement.",
        "Nice product and fair price.",
        "Good experience so far.",
    ],
    3: [
        "Decent item, but average performance.",
        "It is okay for the price.",
        "Works, but not amazing.",
        "Average quality, acceptable for daily use.",
        "Not bad, just expected a bit more.",
    ],
    2: [
        "Not very satisfied with the build quality.",
        "Had some issues after first use.",
        "Below expectations for this price.",
        "Could be improved a lot.",
        "Mediocre experience overall.",
    ],
    1: [
        "Poor quality and not as described.",
        "Disappointed with this product.",
        "Would not recommend.",
        "Stopped working too quickly.",
        "Very frustrating experience.",
    ],
}


def _hash_password(plain: str) -> str:
    return _bcrypt.hashpw(plain.encode(), _bcrypt.gensalt()).decode()


def _weighted_rating() -> int:
    """Generate realistic star distribution with mostly positive ratings."""
    return random.choices([5, 4, 3, 2, 1], weights=[42, 34, 14, 6, 4], k=1)[0]


def _build_user_name(index: int) -> str:
    first = random.choice(FIRST_NAMES)
    last = random.choice(LAST_NAMES)
    return f"{first} {last} {index}"


def _build_user_email(index: int) -> str:
    return f"reviewer_{index:04d}@{REVIEWER_EMAIL_DOMAIN}"


def _ensure_reviewer_users(db, target_users: int) -> List[User]:
    reviewer_users = (
        db.query(User)
        .filter(User.email.ilike(f"%@{REVIEWER_EMAIL_DOMAIN}"))
        .order_by(User.id.asc())
        .all()
    )

    missing = max(0, target_users - len(reviewer_users))
    if missing > 0:
        password_hash = _hash_password(PASSWORD)
        start_index = len(reviewer_users) + 1
        for i in range(start_index, start_index + missing):
            user = User(
                full_name=_build_user_name(i),
                email=_build_user_email(i),
                hashed_password=password_hash,
                is_admin=False,
                is_active=True,
            )
            db.add(user)
        db.flush()

        reviewer_users = (
            db.query(User)
            .filter(User.email.ilike(f"%@{REVIEWER_EMAIL_DOMAIN}"))
            .order_by(User.id.asc())
            .all()
        )

    return reviewer_users


def regenerate_reviews(user_count: int, min_reviews: int, max_reviews: int) -> None:
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        products = db.query(Product).order_by(Product.id.asc()).all()
        if not products:
            raise RuntimeError("No products found. Seed products first before generating reviews.")

        # Remove all existing reviews (demo + real) as requested.
        deleted_reviews = db.query(ProductReview).delete(synchronize_session=False)
        db.flush()

        reviewer_users = _ensure_reviewer_users(db, user_count)
        if len(reviewer_users) < min_reviews:
            raise RuntimeError(
                f"Not enough reviewer users ({len(reviewer_users)}) for min_reviews={min_reviews}."
            )

        total_new_reviews = 0

        for product in products:
            review_count = random.randint(min_reviews, max_reviews)
            review_count = min(review_count, len(reviewer_users))

            selected_users = random.sample(reviewer_users, review_count)
            rating_sum = 0

            for user in selected_users:
                rating = _weighted_rating()
                rating_sum += rating
                comment = random.choice(COMMENT_TEMPLATES[rating])

                db.add(
                    ProductReview(
                        user_id=user.id,
                        product_id=product.id,
                        rating=rating,
                        comment=comment,
                    )
                )

            product.total_reviews = review_count
            product.rating = round(rating_sum / review_count, 1) if review_count else 0
            total_new_reviews += review_count

        db.commit()

        print("=" * 60)
        print("Review regeneration completed")
        print("=" * 60)
        print(f"Products processed: {len(products)}")
        print(f"Old reviews removed: {deleted_reviews}")
        print(f"Reviewer users available: {len(reviewer_users)}")
        print(f"New reviews generated: {total_new_reviews}")
        print(f"Reviewer default password: {PASSWORD}")
        print("=" * 60)

    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Regenerate reviews for all products with many users.")
    parser.add_argument("--users", type=int, default=220, help="Target number of synthetic reviewer users")
    parser.add_argument("--min-reviews", type=int, default=12, help="Minimum reviews per product")
    parser.add_argument("--max-reviews", type=int, default=36, help="Maximum reviews per product")
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    if args.users < 1:
        raise SystemExit("--users must be >= 1")
    if args.min_reviews < 1:
        raise SystemExit("--min-reviews must be >= 1")
    if args.max_reviews < args.min_reviews:
        raise SystemExit("--max-reviews must be >= --min-reviews")

    random.seed()
    regenerate_reviews(
        user_count=args.users,
        min_reviews=args.min_reviews,
        max_reviews=args.max_reviews,
    )
