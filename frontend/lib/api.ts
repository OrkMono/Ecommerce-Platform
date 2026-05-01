// lib/api.ts
// Centralized API client — all HTTP calls to the FastAPI backend go through here.
// This keeps all URLs and headers in one place (separation of concerns).

import { getLanguagePreference, getRegionPreference } from "@/lib/preferences";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const CART_CHANGED_EVENT = "shopwave-cart-changed";

function emitCartChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CART_CHANGED_EVENT));
  }
}

/**
 * Generic fetch wrapper that:
 * - Automatically adds the Authorization header if a token exists
 * - Sends language + region preference headers
 * - Parses JSON responses
 * - Throws descriptive errors on non-2xx responses
 */
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  // Retrieve JWT token stored after login
  const token = typeof window !== "undefined" ? localStorage.getItem("shopwave_token") : null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-ShopWave-Language": getLanguagePreference(),
    "X-ShopWave-Region": getRegionPreference(),
    ...(options.headers as Record<string, string>),
  };

  // Attach JWT to every request that has a token
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail || `HTTP ${res.status}`);
  }

  // 204 No Content responses have no body
  if (res.status === 204) return null as T;

  return res.json();
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { full_name: string; email: string; password: string }) =>
    apiFetch("/auth/register", { method: "POST", body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    apiFetch("/auth/login", { method: "POST", body: JSON.stringify(data) }),
};

// ─── Products ─────────────────────────────────────────────────────────────────
export const productsApi = {
  getAll: (params?: {
    search?: string;
    category_id?: number;
    category_slug?: string;
    min_price?: number;
    max_price?: number;
    min_rating?: number;
    in_stock_only?: boolean;
    sort_by?: "created_at" | "price" | "rating" | "name" | "total_reviews";
    sort_order?: "asc" | "desc";
    skip?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.category_id) query.set("category_id", String(params.category_id));
    if (params?.category_slug) query.set("category_slug", params.category_slug);
    if (params?.min_price !== undefined) query.set("min_price", String(params.min_price));
    if (params?.max_price !== undefined) query.set("max_price", String(params.max_price));
    if (params?.min_rating !== undefined) query.set("min_rating", String(params.min_rating));
    if (params?.in_stock_only !== undefined) query.set("in_stock_only", String(params.in_stock_only));
    if (params?.sort_by) query.set("sort_by", params.sort_by);
    if (params?.sort_order) query.set("sort_order", params.sort_order);
    if (params?.skip !== undefined) query.set("skip", String(params.skip));
    if (params?.limit) query.set("limit", String(params.limit));
    return apiFetch(`/products?${query.toString()}`);
  },

  getById: (id: number) => apiFetch(`/products/${id}`),

  getReviews: (productId: number) => apiFetch(`/products/${productId}/reviews`),

  saveReview: (productId: number, data: { rating: number; comment?: string }) =>
    apiFetch(`/products/${productId}/reviews`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  create: (data: object) =>
    apiFetch("/products", { method: "POST", body: JSON.stringify(data) }),

  update: (id: number, data: object) =>
    apiFetch(`/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  delete: (id: number) =>
    apiFetch(`/products/${id}`, { method: "DELETE" }),

  getCategories: () => apiFetch("/categories"),

  getAllWithMeta: async (params?: {
    search?: string;
    category_id?: number;
    category_slug?: string;
    min_price?: number;
    max_price?: number;
    min_rating?: number;
    in_stock_only?: boolean;
    sort_by?: "created_at" | "price" | "rating" | "name" | "total_reviews";
    sort_order?: "asc" | "desc";
    skip?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.category_id) query.set("category_id", String(params.category_id));
    if (params?.category_slug) query.set("category_slug", params.category_slug);
    if (params?.min_price !== undefined) query.set("min_price", String(params.min_price));
    if (params?.max_price !== undefined) query.set("max_price", String(params.max_price));
    if (params?.min_rating !== undefined) query.set("min_rating", String(params.min_rating));
    if (params?.in_stock_only !== undefined) query.set("in_stock_only", String(params.in_stock_only));
    if (params?.sort_by) query.set("sort_by", params.sort_by);
    if (params?.sort_order) query.set("sort_order", params.sort_order);
    if (params?.skip !== undefined) query.set("skip", String(params.skip));
    if (params?.limit) query.set("limit", String(params.limit));

    const token = typeof window !== "undefined" ? localStorage.getItem("shopwave_token") : null;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-ShopWave-Language": getLanguagePreference(),
      "X-ShopWave-Region": getRegionPreference(),
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${BASE_URL}/products?${query.toString()}`, { headers });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: "Request failed" }));
      throw new Error(error.detail || `HTTP ${res.status}`);
    }

    const items = await res.json();
    const totalCount = Number(res.headers.get("x-total-count") || "0");
    return { items, total_count: totalCount };
  },
};

// ─── Cart ─────────────────────────────────────────────────────────────────────
export const cartApi = {
  get: () => apiFetch("/cart"),

  add: async (product_id: number, quantity: number = 1) => {
    const result = await apiFetch("/cart/add", {
      method: "POST",
      body: JSON.stringify({ product_id, quantity }),
    });
    emitCartChanged();
    return result;
  },

  remove: async (item_id: number) => {
    const result = await apiFetch(`/cart/${item_id}`, { method: "DELETE" });
    emitCartChanged();
    return result;
  },
};

// ─── Orders ───────────────────────────────────────────────────────────────────
export const ordersApi = {
  create: async (shipping_address: string) => {
    const result = await apiFetch("/orders", {
      method: "POST",
      body: JSON.stringify({ shipping_address }),
    });
    emitCartChanged();
    return result;
  },

  getUserOrders: () => apiFetch("/orders/user"),

  getById: (id: number) => apiFetch(`/orders/${id}`),

  createCheckoutSession: (shipping_address: string) =>
    apiFetch("/orders/checkout-session", {
      method: "POST",
      body: JSON.stringify({ shipping_address }),
    }),

  confirmPayment: async (session_id: string) => {
    const result = await apiFetch("/orders/confirm-payment", {
      method: "POST",
      body: JSON.stringify({ session_id }),
    });
    emitCartChanged();
    return result;
  },
};

// ─── Admin ───────────────────────────────────────────────────────────────────
export const adminApi = {
  getUsers: (search?: string) => {
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    return apiFetch(`/admin/users?${query.toString()}`);
  },

  updateUser: (id: number, data: { is_admin?: boolean; is_active?: boolean }) =>
    apiFetch(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  getOrders: () => apiFetch("/admin/orders"),

  updateOrderStatus: (
    id: number,
    data: { status: "pending" | "paid" | "shipped" | "delivered" | "cancelled" }
  ) => apiFetch(`/admin/orders/${id}/status`, { method: "PATCH", body: JSON.stringify(data) }),

  deleteOrder: (id: number) =>
    apiFetch(`/admin/orders/${id}`, { method: "DELETE" }),

  getCategories: () => apiFetch("/admin/categories"),

  createCategory: (data: { name: string; slug: string; description?: string | null }) =>
    apiFetch("/admin/categories", { method: "POST", body: JSON.stringify(data) }),

  updateCategory: (
    id: number,
    data: { name?: string; slug?: string; description?: string | null }
  ) => apiFetch(`/admin/categories/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  deleteCategory: (id: number) =>
    apiFetch(`/admin/categories/${id}`, { method: "DELETE" }),

  getReviews: () => apiFetch("/admin/reviews"),

  deleteReview: (id: number) => apiFetch(`/admin/reviews/${id}`, { method: "DELETE" }),
};
