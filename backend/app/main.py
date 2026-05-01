# main.py
# The entry point of the FastAPI application.
# Run with: uvicorn app.main:app --reload

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.database import engine, Base
from app.models import user, product, cart, order, review   # Register all models with SQLAlchemy
from app.routers import auth, products, cart as cart_router, orders, upload, admin

# ─── Create database tables ───────────────────────────────────────────────────
# This creates all tables if they don't already exist.
# In production, use Alembic migrations instead.
Base.metadata.create_all(bind=engine)

# ─── Initialize FastAPI app ───────────────────────────────────────────────────
app = FastAPI(
    title="ShopWave API",
    description="Full-stack e-commerce backend built with FastAPI and PostgreSQL",
    version="1.0.0",
)

# ─── CORS Middleware ──────────────────────────────────────────────────────────
# CORS (Cross-Origin Resource Sharing) allows the Next.js frontend (localhost:3000)
# to make requests to this backend (localhost:8000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],  # In production, set this to your actual domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],
)

# ─── Register Routers ─────────────────────────────────────────────────────────
# Each router handles a group of related endpoints
app.include_router(auth.router)           # /auth/register, /auth/login
app.include_router(products.router)       # /products, /categories
app.include_router(cart_router.router)    # /cart
app.include_router(orders.router)         # /orders
app.include_router(upload.router)         # /upload/image
app.include_router(admin.router)          # /admin/*

# ─── Static files (uploaded images) ──────────────────────────────────────────
STATIC_DIR = os.path.join(os.path.dirname(__file__), "..", "static")
os.makedirs(os.path.join(STATIC_DIR, "uploads"), exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


# ─── Health Check ─────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
def health_check():
    return {"status": "ok", "message": "ShopWave API is running"}
