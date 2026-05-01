// types/index.ts
// TypeScript type definitions that mirror the backend Pydantic schemas.
// Keeping these in one file makes them easy to import across the entire app.

export interface User {
  id: number;
  full_name: string;
  email: string;
  is_admin: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  stock: number;
  rating: number;
  total_reviews: number;
  category: Category | null;
  created_at: string;
}

export interface ProductReview {
  id: number;
  user_id: number;
  user_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface CartItem {
  id: number;
  product: Product;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  total_price: number;
  item_count: number;
}

export interface OrderItem {
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

export interface Order {
  id: number;
  total_price: number;
  status: OrderStatus;
  shipping_address: string;
  items: OrderItem[];
  created_at: string;
}

export interface AdminUser {
  id: number;
  full_name: string;
  email: string;
  is_admin: boolean;
  is_active: boolean;
  created_at: string;
}

export interface AdminOrder {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  total_price: number;
  status: OrderStatus;
  shipping_address: string;
  created_at: string;
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
}

export interface AdminReview {
  id: number;
  product_id: number;
  product_name: string;
  user_id: number;
  user_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}
