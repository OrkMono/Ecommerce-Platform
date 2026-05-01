"""
seed_data.py — Populates the database with sample categories, products, and an admin user.
Run from the backend/ folder:  .\venv\Scripts\python.exe seed_data.py
"""

import sys
import os

# Ensure the app package is importable when run from backend/
sys.path.insert(0, os.path.dirname(__file__))

from app.database import SessionLocal, engine, Base
from app.models.product import Category, Product
from app.models.user import User
from app.models import cart, order, review  # ensure all models are registered with Base
import bcrypt as _bcrypt

def _hash_password(plain: str) -> str:
    return _bcrypt.hashpw(plain.encode(), _bcrypt.gensalt()).decode()

# ---------------------------------------------------------------------------
# Data definitions
# ---------------------------------------------------------------------------

CATEGORIES = [
    {"name": "Electronics",    "slug": "electronics",    "description": "Gadgets, phones, laptops and more"},
    {"name": "Clothing",       "slug": "clothing",       "description": "Men's, women's and kids' apparel"},
    {"name": "Books",          "slug": "books",          "description": "Bestsellers, textbooks and e-books"},
    {"name": "Home & Kitchen", "slug": "home-kitchen",   "description": "Appliances, furniture and décor"},
    {"name": "Sports",         "slug": "sports",         "description": "Fitness equipment and outdoor gear"},
]

PRODUCTS = [
    # Electronics
    {
        "name": "Wireless Noise-Cancelling Headphones",
        "description": "Premium over-ear headphones with 30-hour battery life and active noise cancellation.",
        "price": 89.99,
        "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
        "stock": 50,
        "rating": 4.5,
        "total_reviews": 312,
        "category_slug": "electronics",
    },
    {
        "name": "Smartphone 128GB",
        "description": "6.5-inch OLED display, triple camera, all-day battery.",
        "price": 499.99,
        "image_url": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400",
        "stock": 30,
        "rating": 4.7,
        "total_reviews": 876,
        "category_slug": "electronics",
    },
    {
        "name": "Laptop 15-inch Pro",
        "description": "Intel Core i7, 16 GB RAM, 512 GB SSD — perfect for work and study.",
        "price": 999.99,
        "image_url": "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400",
        "stock": 15,
        "rating": 4.6,
        "total_reviews": 544,
        "category_slug": "electronics",
    },
    {
        "name": "4K Smart TV 55-inch",
        "description": "Ultra HD display with built-in streaming apps and HDR support.",
        "price": 349.99,
        "image_url": "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=400",
        "stock": 20,
        "rating": 4.4,
        "total_reviews": 201,
        "category_slug": "electronics",
    },
    {
        "name": "Bluetooth Speaker",
        "description": "360° surround sound, waterproof, 12-hour playtime.",
        "price": 45.99,
        "image_url": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400",
        "stock": 80,
        "rating": 4.3,
        "total_reviews": 430,
        "category_slug": "electronics",
    },
    # Clothing
    {
        "name": "Classic Fit T-Shirt",
        "description": "100% cotton, available in 10 colours, pre-shrunk.",
        "price": 14.99,
        "image_url": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400",
        "stock": 200,
        "rating": 4.2,
        "total_reviews": 980,
        "category_slug": "clothing",
    },
    {
        "name": "Slim-Fit Jeans",
        "description": "Stretch denim with a modern slim silhouette.",
        "price": 39.99,
        "image_url": "https://images.unsplash.com/photo-1542272604-787c3835535d?w=400",
        "stock": 120,
        "rating": 4.1,
        "total_reviews": 654,
        "category_slug": "clothing",
    },
    {
        "name": "Winter Hooded Jacket",
        "description": "Waterproof shell with fleece lining — rated to -10°C.",
        "price": 79.99,
        "image_url": "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400",
        "stock": 60,
        "rating": 4.6,
        "total_reviews": 322,
        "category_slug": "clothing",
    },
    {
        "name": "Running Shoes",
        "description": "Lightweight mesh upper with responsive foam midsole.",
        "price": 64.99,
        "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
        "stock": 90,
        "rating": 4.5,
        "total_reviews": 715,
        "category_slug": "clothing",
    },
    # Books
    {
        "name": "Clean Code",
        "description": "A handbook of agile software craftsmanship by Robert C. Martin.",
        "price": 29.99,
        "image_url": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400",
        "stock": 100,
        "rating": 4.8,
        "total_reviews": 1203,
        "category_slug": "books",
    },
    {
        "name": "The Pragmatic Programmer",
        "description": "Your journey to mastery — 20th anniversary edition.",
        "price": 34.99,
        "image_url": "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400",
        "stock": 75,
        "rating": 4.7,
        "total_reviews": 899,
        "category_slug": "books",
    },
    {
        "name": "Python Crash Course",
        "description": "A hands-on, project-based introduction to programming.",
        "price": 24.99,
        "image_url": "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=400",
        "stock": 110,
        "rating": 4.6,
        "total_reviews": 567,
        "category_slug": "books",
    },
    # Home & Kitchen
    {
        "name": "Stainless Steel Cookware Set",
        "description": "10-piece set with tri-ply construction — oven safe to 500°F.",
        "price": 149.99,
        "image_url": "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400",
        "stock": 35,
        "rating": 4.4,
        "total_reviews": 280,
        "category_slug": "home-kitchen",
    },
    {
        "name": "Air Fryer 5.8 Qt",
        "description": "Crispy results with up to 75% less fat. Digital touchscreen.",
        "price": 79.99,
        "image_url": "https://images.unsplash.com/photo-1585515320310-259814833e62?w=400",
        "stock": 45,
        "rating": 4.7,
        "total_reviews": 1102,
        "category_slug": "home-kitchen",
    },
    {
        "name": "Robot Vacuum Cleaner",
        "description": "Smart navigation, auto-charging, compatible with voice assistants.",
        "price": 199.99,
        "image_url": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400",
        "stock": 25,
        "rating": 4.3,
        "total_reviews": 450,
        "category_slug": "home-kitchen",
    },
    {
        "name": "Bamboo Cutting Board Set",
        "description": "Set of 3 eco-friendly cutting boards with juice grooves.",
        "price": 22.99,
        "image_url": "https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?w=400",
        "stock": 150,
        "rating": 4.5,
        "total_reviews": 390,
        "category_slug": "home-kitchen",
    },
    # Sports
    {
        "name": "Yoga Mat Premium",
        "description": "6mm thick non-slip mat with alignment lines, includes carry strap.",
        "price": 29.99,
        "image_url": "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400",
        "stock": 100,
        "rating": 4.6,
        "total_reviews": 730,
        "category_slug": "sports",
    },
    {
        "name": "Adjustable Dumbbell Set",
        "description": "5–52.5 lb range in one compact set. Replaces 15 pairs of weights.",
        "price": 299.99,
        "image_url": "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=400",
        "stock": 20,
        "rating": 4.8,
        "total_reviews": 615,
        "category_slug": "sports",
    },
    {
        "name": "Cycling Helmet",
        "description": "Aerodynamic shell with MIPS technology and 18 vents.",
        "price": 59.99,
        "image_url": "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400",
        "stock": 55,
        "rating": 4.4,
        "total_reviews": 210,
        "category_slug": "sports",
    },
    {
        "name": "Resistance Bands Set",
        "description": "5 levels of resistance, stackable up to 150 lb, includes door anchor.",
        "price": 19.99,
        "image_url": "https://images.unsplash.com/photo-1598300056393-4aac492f4344?w=400",
        "stock": 180,
        "rating": 4.5,
        "total_reviews": 924,
        "category_slug": "sports",
    },
    # ── Additional Electronics ─────────────────────────────────────────────
    {
        "name": "Wireless Charging Pad",
        "description": "15W fast wireless charger compatible with Qi-enabled devices.",
        "price": 24.99,
        "image_url": "https://images.unsplash.com/photo-1586816001966-79b736744398?w=400",
        "stock": 10,
        "rating": 4.3,
        "total_reviews": 185,
        "category_slug": "electronics",
    },
    {
        "name": "Smart Watch Series 5",
        "description": "Health tracking, GPS, heart-rate monitor, 7-day battery.",
        "price": 179.99,
        "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
        "stock": 12,
        "rating": 4.6,
        "total_reviews": 430,
        "category_slug": "electronics",
    },
    {
        "name": "Mechanical Keyboard TKL",
        "description": "Tenkeyless layout, Cherry MX Red switches, RGB backlit.",
        "price": 74.99,
        "image_url": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400",
        "stock": 10,
        "rating": 4.7,
        "total_reviews": 298,
        "category_slug": "electronics",
    },
    {
        "name": "Portable SSD 1TB",
        "description": "USB-C 3.2 Gen 2, read speeds up to 1050 MB/s, shock-resistant.",
        "price": 99.99,
        "image_url": "https://images.unsplash.com/photo-1531492746076-161ca9bcad58?w=400",
        "stock": 10,
        "rating": 4.8,
        "total_reviews": 512,
        "category_slug": "electronics",
    },
    # ── Additional Clothing ────────────────────────────────────────────────
    {
        "name": "Polo Shirt",
        "description": "Pique cotton polo, slim fit, wrinkle-resistant finish.",
        "price": 28.99,
        "image_url": "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=400",
        "stock": 10,
        "rating": 4.2,
        "total_reviews": 143,
        "category_slug": "clothing",
    },
    {
        "name": "Formal Dress Shirt",
        "description": "Non-iron 100% cotton poplin, spread collar, tailored fit.",
        "price": 44.99,
        "image_url": "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=400",
        "stock": 10,
        "rating": 4.4,
        "total_reviews": 211,
        "category_slug": "clothing",
    },
    {
        "name": "Cargo Shorts",
        "description": "Ripstop fabric, 8 pockets, available in khaki and olive.",
        "price": 32.99,
        "image_url": "https://images.unsplash.com/photo-1591195853828-11db59a44f43?w=400",
        "stock": 10,
        "rating": 4.1,
        "total_reviews": 97,
        "category_slug": "clothing",
    },
    {
        "name": "Knit Beanie",
        "description": "Soft acrylic rib-knit, one-size-fits-all, 12 colour options.",
        "price": 12.99,
        "image_url": "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=400",
        "stock": 10,
        "rating": 4.3,
        "total_reviews": 162,
        "category_slug": "clothing",
    },
    # ── Additional Books ───────────────────────────────────────────────────
    {
        "name": "Atomic Habits",
        "description": "An easy and proven way to build good habits and break bad ones — James Clear.",
        "price": 18.99,
        "image_url": "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400",
        "stock": 10,
        "rating": 4.9,
        "total_reviews": 2104,
        "category_slug": "books",
    },
    {
        "name": "The Design of Everyday Things",
        "description": "The classic guide to human-centred design by Don Norman.",
        "price": 22.99,
        "image_url": "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=400",
        "stock": 10,
        "rating": 4.7,
        "total_reviews": 678,
        "category_slug": "books",
    },
    {
        "name": "Deep Work",
        "description": "Rules for focused success in a distracted world — Cal Newport.",
        "price": 16.99,
        "image_url": "https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=400",
        "stock": 10,
        "rating": 4.6,
        "total_reviews": 945,
        "category_slug": "books",
    },
    {
        "name": "JavaScript: The Good Parts",
        "description": "Unearthing the excellence in JavaScript — Douglas Crockford.",
        "price": 27.99,
        "image_url": "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=400",
        "stock": 10,
        "rating": 4.5,
        "total_reviews": 431,
        "category_slug": "books",
    },
    # ── Additional Home & Kitchen ──────────────────────────────────────────
    {
        "name": "Pour-Over Coffee Maker",
        "description": "Borosilicate glass carafe, wooden collar, makes 1–4 cups.",
        "price": 35.99,
        "image_url": "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400",
        "stock": 10,
        "rating": 4.6,
        "total_reviews": 326,
        "category_slug": "home-kitchen",
    },
    {
        "name": "Ergonomic Office Chair",
        "description": "Adjustable lumbar support, mesh back, armrests — 8-hour comfort rating.",
        "price": 249.99,
        "image_url": "https://images.unsplash.com/photo-1505843513577-22bb7d21e455?w=400",
        "stock": 10,
        "rating": 4.5,
        "total_reviews": 187,
        "category_slug": "home-kitchen",
    },
    {
        "name": "LED Desk Lamp",
        "description": "Touch-dimming, 5 colour temperatures, USB charging port on base.",
        "price": 39.99,
        "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400",
        "stock": 10,
        "rating": 4.4,
        "total_reviews": 254,
        "category_slug": "home-kitchen",
    },
    {
        "name": "Stainless Steel Water Bottle 32oz",
        "description": "Double-wall vacuum insulation, keeps cold 24 h / hot 12 h, leak-proof lid.",
        "price": 27.99,
        "image_url": "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400",
        "stock": 10,
        "rating": 4.7,
        "total_reviews": 810,
        "category_slug": "home-kitchen",
    },
    # ── Additional Sports ──────────────────────────────────────────────────
    {
        "name": "Jump Rope Speed Cable",
        "description": "Ball-bearing handles, adjustable 10 ft steel cable, for HIIT training.",
        "price": 14.99,
        "image_url": "https://images.unsplash.com/photo-1598971639058-fab3c3109a34?w=400",
        "stock": 10,
        "rating": 4.4,
        "total_reviews": 389,
        "category_slug": "sports",
    },
    {
        "name": "Foam Roller",
        "description": "High-density EVA foam, 18 inch, for deep-tissue muscle recovery.",
        "price": 21.99,
        "image_url": "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400",
        "stock": 10,
        "rating": 4.5,
        "total_reviews": 472,
        "category_slug": "sports",
    },
    {
        "name": "Hiking Backpack 40L",
        "description": "Rain cover included, hydration bladder compatible, hip belt pockets.",
        "price": 84.99,
        "image_url": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400",
        "stock": 10,
        "rating": 4.6,
        "total_reviews": 283,
        "category_slug": "sports",
    },
    {
        "name": "Swim Goggles Anti-Fog",
        "description": "UV protection, wide-view lens, leak-resistant silicone seal.",
        "price": 18.99,
        "image_url": "https://images.unsplash.com/photo-1576610616656-d3aa5d1f4534?w=400",
        "stock": 10,
        "rating": 4.3,
        "total_reviews": 198,
        "category_slug": "sports",
    },
]

ADMIN_USER = {
    "full_name": "Admin User",
    "email": "admin@shopwave.com",
    "password": "Admin@123456",
    "is_admin": True,
}

# ---------------------------------------------------------------------------
# Seeding logic
# ---------------------------------------------------------------------------

def seed():
    # Create all tables (no-op if they already exist)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # --- Categories ---
        category_map = {}  # slug → Category ORM object
        for cat_data in CATEGORIES:
            existing = db.query(Category).filter(Category.slug == cat_data["slug"]).first()
            if existing:
                print(f"  [skip] Category already exists: {cat_data['name']}")
                category_map[cat_data["slug"]] = existing
            else:
                cat = Category(**cat_data)
                db.add(cat)
                db.flush()  # get the id without committing
                category_map[cat_data["slug"]] = cat
                print(f"  [add]  Category: {cat_data['name']}")

        # --- Products ---
        for prod_data in PRODUCTS:
            slug = prod_data.pop("category_slug")
            category = category_map.get(slug)
            existing = db.query(Product).filter(Product.name == prod_data["name"]).first()
            if existing:
                print(f"  [skip] Product already exists: {prod_data['name']}")
            else:
                product = Product(**prod_data, category_id=category.id if category else None)
                db.add(product)
                print(f"  [add]  Product: {prod_data['name']}")
            prod_data["category_slug"] = slug  # restore for idempotency if run again

        # --- Admin user ---
        existing_admin = db.query(User).filter(User.email == ADMIN_USER["email"]).first()
        if existing_admin:
            print(f"  [skip] Admin user already exists: {ADMIN_USER['email']}")
        else:
            hashed = _hash_password(ADMIN_USER["password"])
            admin = User(
                full_name=ADMIN_USER["full_name"],
                email=ADMIN_USER["email"],
                hashed_password=hashed,
                is_admin=ADMIN_USER["is_admin"],
            )
            db.add(admin)
            print(f"  [add]  Admin user: {ADMIN_USER['email']}  (password: {ADMIN_USER['password']})")

        db.commit()
        print("\nSeed completed successfully!")

    except Exception as e:
        db.rollback()
        print(f"\nError during seeding: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    print("Seeding database...\n")
    seed()
