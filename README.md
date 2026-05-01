# ShopWave — Full-Stack E-Commerce Application

> A modern e-commerce web app built for a school assignment, inspired by Amazon's architecture but with an original design using an Indigo/Teal color palette.

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js 14 (App Router) + TypeScript | UI rendering and routing |
| Styling | Tailwind CSS | Utility-first CSS framework |
| Backend | Python FastAPI | REST API server |
| Database | PostgreSQL + SQLAlchemy ORM | Persistent data storage |
| Authentication | JWT (JSON Web Tokens) | Stateless user sessions |

---

## Folder Structure

```
Amazone Assigment App/
│
├── frontend/                          # Next.js Application
│   ├── app/                           # App Router pages
│   │   ├── layout.tsx                 # Root layout (Navbar + Footer)
│   │   ├── page.tsx                   # Homepage (hero, categories, featured products)
│   │   ├── globals.css                # Global CSS + Tailwind imports
│   │   ├── products/
│   │   │   ├── page.tsx               # Product listing + search + filter
│   │   │   └── [id]/
│   │   │       └── page.tsx           # Product detail page
│   │   ├── cart/
│   │   │   └── page.tsx               # Shopping cart
│   │   ├── checkout/
│   │   │   └── page.tsx               # Checkout + Payment + Confirmation
│   │   ├── auth/
│   │   │   ├── login/page.tsx         # Login form
│   │   │   └── register/page.tsx      # Registration form
│   │   ├── orders/
│   │   │   └── page.tsx               # Order history
│   │   └── admin/
│   │       └── page.tsx               # Admin dashboard (CRUD products)
│   ├── components/
│   │   ├── Navbar.tsx                 # Navigation bar (search, cart, auth links)
│   │   ├── ProductCard.tsx            # Reusable product card
│   │   └── Footer.tsx                 # Site footer
│   ├── lib/
│   │   ├── api.ts                     # Centralized API client (all fetch calls)
│   │   └── auth.ts                    # JWT storage helpers
│   ├── types/
│   │   └── index.ts                   # TypeScript type definitions
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   └── next.config.ts
│
└── backend/                           # FastAPI Application
    ├── app/
    │   ├── main.py                    # App entry point, CORS, router registration
    │   ├── database.py                # SQLAlchemy engine + session factory
    │   ├── models/                    # Database ORM models
    │   │   ├── __init__.py
    │   │   ├── user.py                # Users table
    │   │   ├── product.py             # Products + Categories tables
    │   │   ├── cart.py                # Cart items table
    │   │   └── order.py               # Orders + OrderItems tables
    │   ├── schemas/                   # Pydantic request/response schemas
    │   │   ├── user.py
    │   │   ├── product.py
    │   │   ├── cart.py
    │   │   └── order.py
    │   ├── routers/                   # API route handlers
    │   │   ├── auth.py                # /auth/register, /auth/login
    │   │   ├── products.py            # /products, /categories
    │   │   ├── cart.py                # /cart
    │   │   └── orders.py              # /orders
    │   └── utils/
    │       └── jwt_handler.py         # Token creation + verification
    ├── requirements.txt
    └── .env.example
```

---

## Getting Started

### 1. Backend Setup

```bash
cd backend

# Create a virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
copy .env.example .env
# Edit .env with your PostgreSQL credentials

# Start the server
uvicorn app.main:app --reload
# API available at: http://localhost:8000
# Swagger docs at: http://localhost:8000/docs
```

### 2. Frontend Setup

```bash
cd frontend

# Install Node.js dependencies
npm install

# Start development server
npm run dev
# App available at: http://localhost:3000
```

### 3. Database

Create a PostgreSQL database named `shopwave_db`:
```sql
CREATE DATABASE shopwave_db;
```
Tables are automatically created on first backend startup via SQLAlchemy's `create_all()`.

---

## UX/UI Screen Flow

```
                    ┌─────────────────────────────────────────────┐
                    │              USER AUTHENTICATION             │
                    │                                              │
                    │  /auth/register  ──→  /auth/login           │
                    │         └──────────────┘                     │
                    │              JWT issued                      │
                    └───────────────────┬─────────────────────────┘
                                        │
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                         MAIN SHOPPING FLOW                                   │
│                                                                              │
│   /             →   /products          →   /products/{id}                   │
│  (Homepage)        (Product List)          (Product Detail)                 │
│  Hero banner       Search + filter         Images, description               │
│  Categories        Product grid            Rating, stock, price              │
│  Featured items    Pagination              Add to Cart button                │
│                                                    │                         │
│                                                    ▼                         │
│                                             /cart                            │
│                                          (Shopping Cart)                     │
│                                          Item list, quantities               │
│                                          Price summary                       │
│                                          Remove items                        │
│                                                    │                         │
│                                                    ▼                         │
│                                   ┌───────── /checkout ──────────┐          │
│                                   │  Step 1: Shipping Address    │          │
│                                   │  Step 2: Payment Details     │          │
│                                   │  Step 3: Confirmation ✓      │          │
│                                   └──────────────────────────────┘          │
│                                                    │                         │
│                                                    ▼                         │
│                                             /orders                          │
│                                          (Order History)                     │
└──────────────────────────────────────────────────────────────────────────────┘

ADMIN FLOW:
  Login as admin → /admin
  ├── View all products in table
  ├── Create new product (modal form)
  ├── Edit product (pre-filled modal)
  └── Delete product (with confirmation)
```

---

## Data Flow Diagram

### 1. Load Homepage Products

```
Browser                    Next.js               FastAPI              PostgreSQL
   │                          │                     │                     │
   │── GET /page.tsx ─────────►│                     │                     │
   │                          │── GET /products ────►│                     │
   │                          │                     │── SELECT * FROM ────►│
   │                          │                     │   products LIMIT 8   │
   │                          │                     │◄── rows ────────────│
   │                          │◄── JSON array ──────│                     │
   │◄── Rendered HTML/JS ─────│                     │                     │
```

### 2. Add to Cart Flow

```
User clicks "Add to Cart"
        │
        ▼
Check localStorage → Token exists?
        │ No → Redirect to /auth/login
        │ Yes
        ▼
POST /cart/add  { product_id: 5, quantity: 1 }
  + Authorization: Bearer <JWT>
        │
        ▼
FastAPI: decode JWT → get user_id
        │
        ▼
Query DB: CartItem exists for (user_id, product_id)?
  ├── Yes → UPDATE quantity += 1
  └── No  → INSERT new CartItem
        │
        ▼
Return updated Cart JSON → Update UI
```

### 3. Checkout / Place Order Flow

```
User submits checkout form
        │
        ▼
POST /orders  { "shipping_address": "123 Main St..." }
  + Authorization: Bearer <JWT>
        │
        ▼
FastAPI:
  1. Fetch all CartItems for user
  2. Calculate total price
  3. INSERT into orders table
  4. For each CartItem:
     - INSERT into order_items (price snapshot)
     - UPDATE product.stock -= quantity
     - DELETE from cart_items
  5. COMMIT transaction
        │
        ▼
Return Order JSON → Show confirmation page
```

### 4. Login Flow

```
User submits login form
        │
        ▼
POST /auth/login  { email, password }
        │
        ▼
FastAPI:
  1. Query user by email
  2. bcrypt.verify(password, hashed_password)
  3. Create JWT: { "sub": email, "exp": now+60min }
        │
        ▼
Return { access_token, user }
        │
        ▼
Frontend:
  localStorage.setItem("shopwave_token", token)
  localStorage.setItem("shopwave_user", user)
  Redirect to homepage
```

---

## System Design

### Logical Design — Entity Relationships

```
USERS (1) ─────────────────── (many) ORDERS
   │                                    │
   │                                    │
   └─── (many) CART_ITEMS              (many) ORDER_ITEMS
                 │                              │
                 │                              │
              (many) PRODUCTS (many) ───────────┘
                        │
                        │ (many)
                     CATEGORIES (1)
```

**Relationships:**
- A **User** can have many **Orders** and many **CartItems**
- An **Order** has many **OrderItems** (one per product purchased)
- A **Product** belongs to one **Category**
- A **Product** can appear in many **CartItems** and **OrderItems**

### Physical Design — Database Schema

```sql
-- USERS
CREATE TABLE users (
    id              SERIAL PRIMARY KEY,
    full_name       VARCHAR(100)  NOT NULL,
    email           VARCHAR(255)  UNIQUE NOT NULL,
    hashed_password VARCHAR(255)  NOT NULL,
    is_admin        BOOLEAN       DEFAULT false,
    is_active       BOOLEAN       DEFAULT true,
    created_at      TIMESTAMPTZ   DEFAULT NOW()
);

-- CATEGORIES
CREATE TABLE categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) UNIQUE NOT NULL,
    slug        VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

-- PRODUCTS
CREATE TABLE products (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(255) NOT NULL,
    description   TEXT,
    price         FLOAT        NOT NULL,
    image_url     VARCHAR(500),
    stock         INTEGER      DEFAULT 0,
    rating        FLOAT        DEFAULT 0.0,
    total_reviews INTEGER      DEFAULT 0,
    category_id   INTEGER      REFERENCES categories(id),
    created_at    TIMESTAMPTZ  DEFAULT NOW(),
    updated_at    TIMESTAMPTZ
);

-- CART_ITEMS
CREATE TABLE cart_items (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity   INTEGER NOT NULL DEFAULT 1,
    added_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ORDERS
CREATE TABLE orders (
    id               SERIAL PRIMARY KEY,
    user_id          INTEGER      NOT NULL REFERENCES users(id),
    total_price      FLOAT        NOT NULL,
    status           VARCHAR(20)  DEFAULT 'pending',   -- pending/paid/shipped/delivered/cancelled
    shipping_address VARCHAR(500) NOT NULL,
    created_at       TIMESTAMPTZ  DEFAULT NOW(),
    updated_at       TIMESTAMPTZ
);

-- ORDER_ITEMS
CREATE TABLE order_items (
    id         SERIAL PRIMARY KEY,
    order_id   INTEGER NOT NULL REFERENCES orders(id),
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity   INTEGER NOT NULL,
    unit_price FLOAT   NOT NULL    -- Price snapshot at time of purchase
);
```

---

## API Specification

### Base URL: `http://localhost:8000`

All protected endpoints require header:  
`Authorization: Bearer <JWT_TOKEN>`

---

### Auth Endpoints

#### `POST /auth/register`
**Request:**
```json
{
  "full_name": "Alice Johnson",
  "email": "alice@example.com",
  "password": "securepassword123"
}
```
**Response (201):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "full_name": "Alice Johnson",
    "email": "alice@example.com",
    "is_admin": false,
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

#### `POST /auth/login`
**Request:**
```json
{
  "email": "alice@example.com",
  "password": "securepassword123"
}
```
**Response (200):** Same as register response.

---

### Product Endpoints

#### `GET /products`
Optional query params: `?search=laptop&category_id=1&skip=0&limit=20`

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Wireless Noise-Cancelling Headphones",
    "description": "Premium sound quality with 30-hour battery life.",
    "price": 149.99,
    "image_url": "https://example.com/headphones.jpg",
    "stock": 45,
    "rating": 4.5,
    "total_reviews": 238,
    "category": { "id": 1, "name": "Electronics", "slug": "electronics" },
    "created_at": "2024-01-10T08:00:00Z"
  }
]
```

#### `GET /products/{id}`
**Response (200):** Same as single product object above.

#### `POST /products` *(Admin only)*
**Request:**
```json
{
  "name": "Smart Watch Pro",
  "description": "Health tracking, GPS, and 5-day battery.",
  "price": 299.99,
  "stock": 100,
  "category_id": 1
}
```
**Response (201):** Created product object.

#### `PUT /products/{id}` *(Admin only)*
**Request:** (any fields, all optional)
```json
{ "price": 249.99, "stock": 75 }
```

#### `DELETE /products/{id}` *(Admin only)*
**Response (204):** No content.

---

### Cart Endpoints

#### `GET /cart` *(Auth required)*
**Response (200):**
```json
{
  "items": [
    {
      "id": 12,
      "product": { "id": 1, "name": "Headphones", "price": 149.99, ... },
      "quantity": 2
    }
  ],
  "total_price": 299.98,
  "item_count": 2
}
```

#### `POST /cart/add` *(Auth required)*
**Request:**
```json
{ "product_id": 1, "quantity": 1 }
```
**Response (200):** Updated full cart object.

#### `DELETE /cart/{item_id}` *(Auth required)*
**Response (200):** Updated full cart object.

---

### Order Endpoints

#### `POST /orders` *(Auth required)*
**Request:**
```json
{ "shipping_address": "123 Main St, Springfield, IL 62701, US" }
```
**Response (201):**
```json
{
  "id": 42,
  "total_price": 299.98,
  "status": "pending",
  "shipping_address": "123 Main St, Springfield, IL 62701, US",
  "items": [
    {
      "product_id": 1,
      "product_name": "Wireless Headphones",
      "quantity": 2,
      "unit_price": 149.99,
      "subtotal": 299.98
    }
  ],
  "created_at": "2024-01-15T12:00:00Z"
}
```

#### `GET /orders/user` *(Auth required)*
**Response (200):**
```json
{
  "orders": [ ... array of order objects ... ],
  "total_count": 5
}
```

---

## Technology Explanation

### Why Next.js (App Router)?
- **Server-side rendering (SSR)**: Pages load fast because HTML is generated on the server.
- **App Router**: New routing system with layouts — the `layout.tsx` file wraps all pages with the Navbar automatically.
- **TypeScript**: Catches type errors at compile time, preventing runtime bugs.

### Why FastAPI?
- **Automatic API docs**: Visit `/docs` for interactive Swagger documentation.
- **Pydantic validation**: Request bodies are automatically validated — if a field is missing or the wrong type, FastAPI returns a clear error.
- **Fast**: One of the fastest Python web frameworks (comparable to Node.js).

### Why PostgreSQL + SQLAlchemy?
- **PostgreSQL**: Reliable, open-source relational database with full ACID compliance.
- **SQLAlchemy ORM**: Write Python classes instead of raw SQL. Relationships between tables are handled automatically.
- **Separation**: Models (how data is stored) are separate from Schemas (how data is presented via the API).

### Why JWT?
- **Stateless**: The server doesn't need to store sessions. The token itself contains the user information.
- **Secure**: Tokens are signed with a secret key — they can't be forged.
- **Flow**: Login → server creates token → client stores it → client sends it with every request → server verifies it.

### Why Tailwind CSS?
- **Utility-first**: Style directly in HTML/JSX using classes like `bg-indigo-600`, `text-white`, `p-4`.
- **No CSS files**: All styles are inline classes, making components self-contained.
- **Responsive**: Built-in responsive prefixes like `md:grid-cols-4` (apply only on medium+ screens).

---

## Security Features

| Feature | Implementation |
|---------|---------------|
| Password hashing | `bcrypt` via `passlib` — never stores plain text |
| JWT expiration | Tokens expire after 60 minutes |
| Admin-only endpoints | `require_admin` dependency checks `user.is_admin` |
| User data isolation | Orders/cart filtered by `user_id` from JWT |
| CORS protection | Only `localhost:3000` can call the API |
| Input validation | Pydantic validates all request bodies |
| SQL injection | SQLAlchemy uses parameterized queries |

---

## Color Palette

| Color | Hex | Usage |
|-------|-----|-------|
| Primary Indigo | `#4F46E5` | Buttons, links, active states |
| Dark Navy | `#1E1B4B` | Navbar background |
| Emerald Accent | `#10B981` | Success, CTA buttons |
| Slate Gray | `#64748B` | Body text, secondary info |
| Light Background | `#F8FAFC` | Page background |
