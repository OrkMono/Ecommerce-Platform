"use client";
// app/admin/page.tsx — Admin Dashboard
// Data flow: Admin loads page → fetch all products → display table with edit/delete
// Admin can also add new products via the form on the right.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X, ImagePlay, Users, ShoppingBag, Tags, Palette, MessageSquareWarning } from "lucide-react";
import { productsApi, adminApi } from "@/lib/api";
import { getUser, isLoggedIn } from "@/lib/auth";
import { BannerSlide, BG_OPTIONS, getBanners, saveBanners } from "@/lib/banners";
import { DEFAULT_LOGO_URL, getLogoUrl, setLogoUrl } from "@/lib/branding";
import ImageUploadField from "@/components/ImageUploadField";
import type { Product, Category, AdminUser, AdminOrder, OrderStatus, AdminCategory, AdminReview } from "@/types";

interface ProductForm {
  name: string;
  description: string;
  price: string;
  stock: string;
  image_url: string;
  category_id: string;
}

interface CategoryForm {
  name: string;
  slug: string;
  description: string;
}

const EMPTY_FORM: ProductForm = { name: "", description: "", price: "", stock: "", image_url: "", category_id: "" };

const EMPTY_BANNER: Omit<BannerSlide, "id"> = {
  title: "",
  subtitle: "",
  cta: "Shop Now",
  link: "/products",
  bg: BG_OPTIONS[0].value,
  image_url: "",
};

const EMPTY_CATEGORY_FORM: CategoryForm = {
  name: "",
  slug: "",
  description: "",
};

function formatUtcDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 10);
}

function formatUtcDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

export default function AdminPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // Tabs
  const [activeTab, setActiveTab] = useState<"products" | "banners" | "orders" | "users" | "categories" | "branding" | "reviews">("products");

  // Banner state
  const [banners, setBanners] = useState<BannerSlide[]>([]);
  const [showBannerForm, setShowBannerForm] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerForm, setBannerForm] = useState<Omit<BannerSlide, "id">>(EMPTY_BANNER);
  const [bannerMessage, setBannerMessage] = useState("");

  // Orders + Users state
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [adminMessage, setAdminMessage] = useState("");

  // Categories management state
  const [adminCategories, setAdminCategories] = useState<AdminCategory[]>([]);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryForm>(EMPTY_CATEGORY_FORM);
  const [logoUrl, setLogoUrlState] = useState<string>(DEFAULT_LOGO_URL);
  const [adminReviews, setAdminReviews] = useState<AdminReview[]>([]);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);

  // Admin search/filter/sort controls
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("all");
  const [productStockFilter, setProductStockFilter] = useState<"all" | "in" | "out" | "low">("all");
  const [productSort, setProductSort] = useState<"newest" | "name" | "price_desc" | "price_asc" | "stock_asc" | "rating_desc">("newest");

  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<"all" | "admin" | "customer">("all");
  const [userStatusFilter, setUserStatusFilter] = useState<"all" | "active" | "disabled">("all");
  const [userSort, setUserSort] = useState<"newest" | "oldest" | "name">("newest");

  const [categorySearch, setCategorySearch] = useState("");
  const [categorySort, setCategorySort] = useState<"name" | "slug" | "newest">("name");

  useEffect(() => {
    // Only admins can access this page
    if (!isLoggedIn() || !getUser()?.is_admin) {
      router.push("/");
      return;
    }
    setBanners(getBanners());
    setLogoUrlState(getLogoUrl());
    loadData();
  }, [router]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        prodsResult,
        catsResult,
        ordersResult,
        usersResult,
        categoriesResult,
        reviewsResult,
      ] = await Promise.allSettled([
        productsApi.getAll({ limit: 100 }),
        productsApi.getCategories(),
        adminApi.getOrders(),
        adminApi.getUsers(),
        adminApi.getCategories(),
        adminApi.getReviews(),
      ]);

      const errors: string[] = [];

      if (prodsResult.status === "fulfilled") {
        setProducts(prodsResult.value as Product[]);
      } else {
        errors.push(`products: ${prodsResult.reason?.message || "failed"}`);
      }

      if (catsResult.status === "fulfilled") {
        setCategories(catsResult.value as Category[]);
      } else {
        errors.push(`categories: ${catsResult.reason?.message || "failed"}`);
      }

      if (ordersResult.status === "fulfilled") {
        setOrders((ordersResult.value as { orders: AdminOrder[] }).orders || []);
      } else {
        errors.push(`orders: ${ordersResult.reason?.message || "failed"}`);
      }

      if (usersResult.status === "fulfilled") {
        setUsers((usersResult.value as { users: AdminUser[] }).users || []);
      } else {
        errors.push(`users: ${usersResult.reason?.message || "failed"}`);
      }

      if (categoriesResult.status === "fulfilled") {
        setAdminCategories((categoriesResult.value as { categories: AdminCategory[] }).categories || []);
      } else {
        errors.push(`admin categories: ${categoriesResult.reason?.message || "failed"}`);
      }

      if (reviewsResult.status === "fulfilled") {
        setAdminReviews((reviewsResult.value as { reviews: AdminReview[] }).reviews || []);
      } else {
        errors.push(`reviews: ${reviewsResult.reason?.message || "failed"}`);
      }

      if (errors.length > 0) {
        const hasAuthError = errors.some((e) => e.toLowerCase().includes("could not validate credentials"));
        setAdminMessage(
          hasAuthError
            ? "Your admin session has expired. Please log in again."
            : `Some admin data failed to load: ${errors.join(" | ")}`
        );
      }
    } catch (err: any) {
      console.error(err);
      setAdminMessage(err?.message || "Failed to load admin data.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: OrderStatus) => {
    try {
      const updated = await adminApi.updateOrderStatus(orderId, { status }) as AdminOrder;
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setAdminMessage(`Order #${orderId} marked as ${status}.`);
      setTimeout(() => setAdminMessage(""), 2500);
    } catch (err: any) {
      setAdminMessage(err.message);
      setTimeout(() => setAdminMessage(""), 2500);
    }
  };

  const handleDeleteOrder = async (orderId: number) => {
    if (!confirm(`Are you sure you want to delete order #${orderId}? This action cannot be undone.`)) {
      return;
    }
    try {
      await adminApi.deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setAdminMessage(`Order #${orderId} deleted successfully.`);
      setTimeout(() => setAdminMessage(""), 2500);
    } catch (err: any) {
      setAdminMessage(err.message);
      setTimeout(() => setAdminMessage(""), 2500);
    }
  };

  const handleToggleUserAdmin = async (userId: number, nextAdmin: boolean) => {
    try {
      const updated = await adminApi.updateUser(userId, { is_admin: nextAdmin }) as AdminUser;
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setAdminMessage(`User role updated for ${updated.email}.`);
      setTimeout(() => setAdminMessage(""), 2500);
    } catch (err: any) {
      setAdminMessage(err.message);
      setTimeout(() => setAdminMessage(""), 2500);
    }
  };

  const handleToggleUserActive = async (userId: number, nextActive: boolean) => {
    try {
      const updated = await adminApi.updateUser(userId, { is_active: nextActive }) as AdminUser;
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      setAdminMessage(`User status updated for ${updated.email}.`);
      setTimeout(() => setAdminMessage(""), 2500);
    } catch (err: any) {
      setAdminMessage(err.message);
      setTimeout(() => setAdminMessage(""), 2500);
    }
  };

  const openCreate = () => { setForm(EMPTY_FORM); setEditingId(null); setShowForm(true); };

  const openCreateCategory = () => {
    setCategoryForm(EMPTY_CATEGORY_FORM);
    setEditingCategoryId(null);
    setShowCategoryForm(true);
  };

  const openEditCategory = (cat: AdminCategory) => {
    setCategoryForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
    });
    setEditingCategoryId(cat.id);
    setShowCategoryForm(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: categoryForm.name,
        slug: categoryForm.slug,
        description: categoryForm.description || null,
      };

      if (editingCategoryId) {
        await adminApi.updateCategory(editingCategoryId, payload);
        setAdminMessage("Category updated successfully.");
      } else {
        await adminApi.createCategory(payload);
        setAdminMessage("Category created successfully.");
      }

      setShowCategoryForm(false);
      await loadData();
      setTimeout(() => setAdminMessage(""), 2500);
    } catch (err: any) {
      setAdminMessage(err.message);
      setTimeout(() => setAdminMessage(""), 2500);
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm("Delete this category? Products in this category will be uncategorized.")) return;
    try {
      await adminApi.deleteCategory(id);
      setAdminCategories((prev) => prev.filter((c) => c.id !== id));
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setAdminMessage("Category deleted.");
      setTimeout(() => setAdminMessage(""), 2500);
    } catch (err: any) {
      setAdminMessage(err.message);
      setTimeout(() => setAdminMessage(""), 2500);
    }
  };

  const handleSaveBranding = () => {
    setLogoUrl(logoUrl);
    setAdminMessage("Logo updated successfully.");
    setTimeout(() => setAdminMessage(""), 2500);
  };

  const handleResetBranding = () => {
    setLogoUrlState(DEFAULT_LOGO_URL);
    setLogoUrl(DEFAULT_LOGO_URL);
    setAdminMessage("Logo reset to default.");
    setTimeout(() => setAdminMessage(""), 2500);
  };

  // ── Banner CRUD ───────────────────────────────────────────────────────
  const openCreateBanner = () => {
    setBannerForm(EMPTY_BANNER);
    setEditingBannerId(null);
    setShowBannerForm(true);
  };

  const openEditBanner = (b: BannerSlide) => {
    setBannerForm({ title: b.title, subtitle: b.subtitle, cta: b.cta, link: b.link, bg: b.bg, image_url: b.image_url ?? "" });
    setEditingBannerId(b.id);
    setShowBannerForm(true);
  };

  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = editingBannerId
      ? banners.map((b) => b.id === editingBannerId ? { ...bannerForm, id: editingBannerId } : b)
      : [...banners, { ...bannerForm, id: String(Date.now()) }];
    saveBanners(updated);
    setBanners(updated);
    setShowBannerForm(false);
    setBannerMessage(editingBannerId ? "Banner updated!" : "Banner added!");
    setTimeout(() => setBannerMessage(""), 3000);
  };

  const handleDeleteBanner = (id: string) => {
    if (!confirm("Delete this banner slide?")) return;
    const updated = banners.filter((b) => b.id !== id);
    saveBanners(updated);
    setBanners(updated);
  };

  const moveBanner = (id: string, dir: -1 | 1) => {
    const idx = banners.findIndex((b) => b.id === id);
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= banners.length) return;
    const updated = [...banners];
    [updated[idx], updated[newIdx]] = [updated[newIdx], updated[idx]];
    saveBanners(updated);
    setBanners(updated);
  };

  const openEdit = (product: Product) => {
    setForm({
      name: product.name,
      description: product.description || "",
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url || "",
      category_id: product.category ? String(product.category.id) : "",
    });
    setEditingId(product.id);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description || null,
        price: parseFloat(form.price),
        stock: parseInt(form.stock),
        image_url: form.image_url || null,
        category_id: form.category_id ? parseInt(form.category_id) : null,
      };

      if (editingId) {
        await productsApi.update(editingId, payload);
        setMessage("Product updated successfully!");
      } else {
        await productsApi.create(payload);
        setMessage("Product created successfully!");
      }

      setShowForm(false);
      await loadData();
    } catch (err: any) {
      setMessage(err.message);
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this product? This cannot be undone.")) return;
    try {
      await productsApi.delete(id);
      setProducts(products.filter((p) => p.id !== id));
      setMessage("Product deleted.");
      setTimeout(() => setMessage(""), 2000);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!confirm("Delete this review?")) return;
    try {
      await adminApi.deleteReview(reviewId);
      setAdminReviews((prev) => prev.filter((r) => r.id !== reviewId));
      // Refresh products to keep rating stats in sync after moderation.
      const prods = await productsApi.getAll({ limit: 100 });
      setProducts(prods as Product[]);
      setAdminMessage("Review removed successfully.");
      setTimeout(() => setAdminMessage(""), 2500);
    } catch (err: any) {
      setAdminMessage(err.message);
      setTimeout(() => setAdminMessage(""), 2500);
    }
  };

  const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock <= lowStockThreshold);

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    let rows = [...products];

    if (query) {
      rows = rows.filter((p) =>
        p.name.toLowerCase().includes(query) ||
        String(p.id).includes(query) ||
        (p.category?.name || "").toLowerCase().includes(query)
      );
    }

    if (productCategoryFilter !== "all") {
      rows = rows.filter((p) => {
        if (productCategoryFilter === "uncategorized") return !p.category;
        return String(p.category?.id || "") === productCategoryFilter;
      });
    }

    if (productStockFilter === "in") {
      rows = rows.filter((p) => p.stock > 0);
    } else if (productStockFilter === "out") {
      rows = rows.filter((p) => p.stock === 0);
    } else if (productStockFilter === "low") {
      rows = rows.filter((p) => p.stock > 0 && p.stock <= lowStockThreshold);
    }

    rows.sort((a, b) => {
      switch (productSort) {
        case "name":
          return a.name.localeCompare(b.name);
        case "price_desc":
          return b.price - a.price;
        case "price_asc":
          return a.price - b.price;
        case "stock_asc":
          return a.stock - b.stock;
        case "rating_desc":
          return b.rating - a.rating;
        case "newest":
        default:
          return b.id - a.id;
      }
    });

    return rows;
  }, [products, productSearch, productCategoryFilter, productStockFilter, productSort, lowStockThreshold]);

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    let rows = [...users];

    if (query) {
      rows = rows.filter((u) =>
        (u.full_name || "").toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        String(u.id).includes(query)
      );
    }

    if (userRoleFilter !== "all") {
      rows = rows.filter((u) => (userRoleFilter === "admin" ? u.is_admin : !u.is_admin));
    }

    if (userStatusFilter !== "all") {
      rows = rows.filter((u) => (userStatusFilter === "active" ? u.is_active : !u.is_active));
    }

    rows.sort((a, b) => {
      if (userSort === "name") return (a.full_name || "").localeCompare(b.full_name || "");
      const aTime = new Date(a.created_at).getTime();
      const bTime = new Date(b.created_at).getTime();
      return userSort === "oldest" ? aTime - bTime : bTime - aTime;
    });

    return rows;
  }, [users, userSearch, userRoleFilter, userStatusFilter, userSort]);

  const filteredAdminCategories = useMemo(() => {
    const query = categorySearch.trim().toLowerCase();
    let rows = [...adminCategories];

    if (query) {
      rows = rows.filter((c) =>
        c.name.toLowerCase().includes(query) ||
        c.slug.toLowerCase().includes(query) ||
        (c.description || "").toLowerCase().includes(query)
      );
    }

    rows.sort((a, b) => {
      if (categorySort === "slug") return a.slug.localeCompare(b.slug);
      if (categorySort === "newest") return b.id - a.id;
      return a.name.localeCompare(b.name);
    });

    return rows;
  }, [adminCategories, categorySearch, categorySort]);

  if (loading) return <div className="text-center py-20">Loading dashboard...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your store content</p>
        </div>
        {activeTab === "products" && (
          <button onClick={openCreate} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> Add Product
          </button>
        )}
        {activeTab === "banners" && (
          <button onClick={openCreateBanner} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> Add Banner
          </button>
        )}
        {activeTab === "categories" && (
          <button onClick={openCreateCategory} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> Add Category
          </button>
        )}
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 mb-6 border-b border-slate-200">
        <button
          onClick={() => setActiveTab("products")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "products" ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Products
        </button>
        <button
          onClick={() => setActiveTab("banners")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "banners" ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <ImagePlay size={15} /> Hero Banners
        </button>
        <button
          onClick={() => setActiveTab("orders")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "orders" ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <ShoppingBag size={15} /> Orders
        </button>
        <button
          onClick={() => setActiveTab("users")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "users" ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Users size={15} /> Users
        </button>
        <button
          onClick={() => setActiveTab("categories")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "categories" ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Tags size={15} /> Categories
        </button>
        <button
          onClick={() => setActiveTab("branding")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "branding" ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <Palette size={15} /> Branding
        </button>
        <button
          onClick={() => setActiveTab("reviews")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "reviews" ? "border-cyan-600 text-cyan-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          <MessageSquareWarning size={15} /> Reviews
        </button>
      </div>

      {adminMessage && (
        <div className="bg-cyan-50 border border-cyan-200 text-cyan-800 px-4 py-3 rounded-lg mb-4 text-sm">
          {adminMessage}
        </div>
      )}

      {/* ═══════════════════════════════ PRODUCTS TAB ═══════════════════════════════ */}
      {activeTab === "products" && (<>

      {/* Status message */}
      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg mb-4 text-sm">
          {message}
        </div>
      )}

      {/* Stats cards */}
      <div className="grid grid-cols-2 gap-4 mb-8 md:grid-cols-4">
        <div className="card p-5 text-center">
          <p className="text-3xl font-bold text-cyan-700">{products.length}</p>
          <p className="text-slate-500 text-sm mt-1">Total Products</p>
        </div>
        <div className="card p-5 text-center">
          <p className="text-3xl font-bold text-emerald-600">{categories.length}</p>
          <p className="text-slate-500 text-sm mt-1">Categories</p>
        </div>
        <div className="card p-5 text-center">
          <p className="text-3xl font-bold text-amber-500">{products.filter(p => p.stock === 0).length}</p>
          <p className="text-slate-500 text-sm mt-1">Out of Stock</p>
        </div>
        <div className="card p-5 text-center">
          <p className="text-3xl font-bold text-orange-500">{lowStockProducts.length}</p>
          <p className="text-slate-500 text-sm mt-1">Low Stock Alerts</p>
        </div>
      </div>

      <div className="card p-4 mb-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="font-semibold text-slate-800">Low-Stock Monitor</h3>
          <div className="flex items-center gap-2 text-sm">
            <label className="text-slate-500">Alert when stock ≤</label>
            <select
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(Number(e.target.value))}
              className="rounded border border-slate-300 px-2 py-1"
            >
              <option value={3}>3</option>
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={15}>15</option>
            </select>
          </div>
        </div>
        {lowStockProducts.length === 0 ? (
          <p className="text-sm text-slate-500">No low-stock items for this threshold.</p>
        ) : (
          <div className="grid gap-2 md:grid-cols-2">
            {lowStockProducts.slice(0, 8).map((p) => (
              <div key={p.id} className="rounded border border-orange-200 bg-orange-50 px-3 py-2 text-sm">
                <span className="font-medium text-slate-800">{p.name}</span>
                <span className="ml-2 text-orange-700">({p.stock} left)</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card p-4 mb-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Search products</label>
            <input
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              className="input-field"
              placeholder="Search by name, ID, or category"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Category</label>
            <select value={productCategoryFilter} onChange={(e) => setProductCategoryFilter(e.target.value)} className="input-field min-w-[180px]">
              <option value="all">All categories</option>
              <option value="uncategorized">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Stock</label>
            <select value={productStockFilter} onChange={(e) => setProductStockFilter(e.target.value as "all" | "in" | "out" | "low")} className="input-field min-w-[150px]">
              <option value="all">All</option>
              <option value="in">In stock</option>
              <option value="out">Out of stock</option>
              <option value="low">Low stock</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Sort</label>
            <select value={productSort} onChange={(e) => setProductSort(e.target.value as "newest" | "name" | "price_desc" | "price_asc" | "stock_asc" | "rating_desc")} className="input-field min-w-[170px]">
              <option value="newest">Newest</option>
              <option value="name">Name A-Z</option>
              <option value="price_desc">Price high-low</option>
              <option value="price_asc">Price low-high</option>
              <option value="stock_asc">Stock low-high</option>
              <option value="rating_desc">Rating high-low</option>
            </select>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">Showing {filteredProducts.length} of {products.length} products</p>
      </div>

      {/* Products table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Product</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-600">Category</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-600">Price</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-600">Stock</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-600">Rating</th>
                <th className="text-center px-4 py-3 font-semibold text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredProducts.map((product) => (
                <tr key={product.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800 line-clamp-1">{product.name}</div>
                    <div className="text-xs text-slate-400">ID: {product.id}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{product.category?.name || "—"}</td>
                  <td className="px-4 py-3 text-right font-medium">${product.price.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`font-medium ${product.stock === 0 ? "text-red-500" : product.stock < 5 ? "text-amber-500" : "text-slate-700"}`}>
                      {product.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-500">⭐ {product.rating.toFixed(1)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => openEdit(product)} className="text-cyan-600 hover:text-cyan-800 p-1" aria-label="Edit">
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => handleDelete(product.id)} className="text-red-400 hover:text-red-600 p-1" aria-label="Delete">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">No products match your filters.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      </>)}

      {/* ═══════════════════════════════ BANNERS TAB ════════════════════════════════ */}
      {activeTab === "banners" && (
        <div>
          {bannerMessage && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {bannerMessage}
            </div>
          )}

          {banners.length === 0 ? (
            <div className="card p-10 text-center text-slate-400">
              <ImagePlay size={40} className="mx-auto mb-3 opacity-40" />
              <p>No banner slides yet. Click "Add Banner" to create one.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {banners.map((b, idx) => (
                <div key={b.id} className="card p-4 flex items-center gap-4">
                  {/* Colour swatch / image thumbnail */}
                  {b.image_url ? (
                    <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
                      <img src={b.image_url} alt="" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-xl flex-shrink-0" style={{ background: b.bg }} />
                  )}

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{b.title}</p>
                    <p className="text-sm text-slate-400 truncate">{b.subtitle}</p>
                    <p className="text-xs text-slate-400 mt-0.5">Button: <span className="font-medium text-slate-600">{b.cta}</span> → <span className="font-medium text-cyan-600">{b.link}</span></p>
                  </div>

                  {/* Order + actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => moveBanner(b.id, -1)}
                      disabled={idx === 0}
                      className="px-2 py-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 text-lg leading-none"
                      title="Move up"
                    >↑</button>
                    <button
                      onClick={() => moveBanner(b.id, 1)}
                      disabled={idx === banners.length - 1}
                      className="px-2 py-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 text-lg leading-none"
                      title="Move down"
                    >↓</button>
                    <button onClick={() => openEditBanner(b)} className="text-cyan-600 hover:text-cyan-800 p-1" title="Edit">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => handleDeleteBanner(b.id)} className="text-red-400 hover:text-red-600 p-1" title="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════ ORDERS TAB ═════════════════════════════════ */}
      {activeTab === "orders" && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Order Management</h2>
            <span className="text-xs text-slate-400">{orders.length} total orders</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Order</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Customer</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">Total</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Address</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Status</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">#{order.id}</div>
                      <div className="text-xs text-slate-400">{formatUtcDateTime(order.created_at)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-700">{order.user_name}</div>
                      <div className="text-xs text-slate-400">{order.user_email}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">${order.total_price.toFixed(2)}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-[280px] truncate">{order.shipping_address}</td>
                    <td className="px-4 py-3">
                      <select
                        value={order.status}
                        onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        <option value="pending">pending</option>
                        <option value="paid">paid</option>
                        <option value="shipped">shipped</option>
                        <option value="delivered">delivered</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleDeleteOrder(order.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded inline-flex items-center justify-center transition-colors"
                        title="Delete order"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════ USERS TAB ══════════════════════════════════ */}
      {activeTab === "users" && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">User Management</h2>
            <span className="text-xs text-slate-400">{filteredUsers.length} / {users.length} users</span>
          </div>
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/40">
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Search users</label>
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="input-field"
                  placeholder="Search by name, email, or ID"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Role</label>
                <select value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value as "all" | "admin" | "customer")} className="input-field min-w-[140px]">
                  <option value="all">All roles</option>
                  <option value="admin">Admin</option>
                  <option value="customer">Customer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Status</label>
                <select value={userStatusFilter} onChange={(e) => setUserStatusFilter(e.target.value as "all" | "active" | "disabled")} className="input-field min-w-[140px]">
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="disabled">Disabled</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Sort</label>
                <select value={userSort} onChange={(e) => setUserSort(e.target.value as "newest" | "oldest" | "name")} className="input-field min-w-[150px]">
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="name">Name A-Z</option>
                </select>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">User</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Joined</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Role</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{u.full_name}</div>
                      <div className="text-xs text-slate-400">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatUtcDate(u.created_at)}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.is_admin ? "admin" : "customer"}
                        onChange={(e) => handleToggleUserAdmin(u.id, e.target.value === "admin")}
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        <option value="customer">Customer</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.is_active ? "active" : "disabled"}
                        onChange={(e) => handleToggleUserActive(u.id, e.target.value === "active")}
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        <option value="active">Active</option>
                        <option value="disabled">Disabled</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-slate-500">No users match your filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════ CATEGORIES TAB ═════════════════════════════ */}
      {activeTab === "categories" && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Category Management</h2>
            <span className="text-xs text-slate-400">{filteredAdminCategories.length} / {adminCategories.length} categories</span>
          </div>
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/40">
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Search categories</label>
                <input
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  className="input-field"
                  placeholder="Search by name, slug, or description"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">Sort</label>
                <select value={categorySort} onChange={(e) => setCategorySort(e.target.value as "name" | "slug" | "newest")} className="input-field min-w-[160px]">
                  <option value="name">Name A-Z</option>
                  <option value="slug">Slug A-Z</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Name</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Slug</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Description</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredAdminCategories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{cat.name}</td>
                    <td className="px-4 py-3 text-slate-500">{cat.slug}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-[360px] truncate">{cat.description || "-"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => openEditCategory(cat)} className="text-cyan-600 hover:text-cyan-800 p-1" aria-label="Edit category">
                          <Pencil size={16} />
                        </button>
                        <button onClick={() => handleDeleteCategory(cat.id)} className="text-red-400 hover:text-red-600 p-1" aria-label="Delete category">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredAdminCategories.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-slate-500">No categories match your filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════ BRANDING TAB ═══════════════════════════════ */}
      {activeTab === "branding" && (
        <div className="card p-6 max-w-2xl">
          <h2 className="text-lg font-semibold text-slate-800">Logo Branding</h2>
          <p className="mt-1 text-sm text-slate-500">This logo appears on the left side of the navbar next to KHshop.</p>

          <div className="mt-4">
            <ImageUploadField
              label="Logo image (URL or upload)"
              value={logoUrl}
              onChange={(url) => setLogoUrlState(url)}
              placeholder="https://example.com/logo.png"
            />
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button type="button" onClick={handleSaveBranding} className="btn-primary px-5 py-2.5">Save Logo</button>
            <button type="button" onClick={handleResetBranding} className="btn-secondary px-5 py-2.5">Reset Default</button>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════ REVIEWS TAB ════════════════════════════════ */}
      {activeTab === "reviews" && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Review Moderation</h2>
            <span className="text-xs text-slate-400">{adminReviews.length} reviews</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Product</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">User</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Rating</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Comment</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {adminReviews.map((review) => (
                  <tr key={review.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{review.product_name}</div>
                      <div className="text-xs text-slate-400">Product ID: {review.product_id}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{review.user_name}</td>
                    <td className="px-4 py-3 text-amber-600">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-[360px] truncate">{review.comment || "-"}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleDeleteReview(review.id)}
                        className="rounded border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-100"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Product Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">{editingId ? "Edit Product" : "Add New Product"}</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-700">
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Product Name *</label>
                <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="input-field" placeholder="Wireless Headphones" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="input-field h-20 resize-none" placeholder="Product description..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Price ($) *</label>
                  <input required type="number" step="0.01" min="0" value={form.price} onChange={e => setForm({...form, price: e.target.value})} className="input-field" placeholder="29.99" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Stock *</label>
                  <input required type="number" min="0" value={form.stock} onChange={e => setForm({...form, stock: e.target.value})} className="input-field" placeholder="100" />
                </div>
              </div>
              <ImageUploadField
                label="Product Image"
                value={form.image_url}
                onChange={(url) => setForm({...form, image_url: url})}
                placeholder="https://images.unsplash.com/..."
              />
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select value={form.category_id} onChange={e => setForm({...form, category_id: e.target.value})} className="input-field">
                  <option value="">— None —</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="btn-primary flex-1 py-2.5">
                  {saving ? "Saving..." : editingId ? "Update Product" : "Create Product"}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary px-6 py-2.5">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Add/Edit Banner Modal */}
      {showBannerForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">{editingBannerId ? "Edit Banner" : "Add Banner Slide"}</h2>
              <button onClick={() => setShowBannerForm(false)} className="text-slate-400 hover:text-slate-700">
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Headline *</label>
                <input required value={bannerForm.title} onChange={e => setBannerForm({...bannerForm, title: e.target.value})} className="input-field" placeholder="Today's Deals — Up to 70% Off" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Sub-text</label>
                <input value={bannerForm.subtitle} onChange={e => setBannerForm({...bannerForm, subtitle: e.target.value})} className="input-field" placeholder="See all offers" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Button Label *</label>
                  <input required value={bannerForm.cta} onChange={e => setBannerForm({...bannerForm, cta: e.target.value})} className="input-field" placeholder="Shop Now" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Button Link *</label>
                  <input required value={bannerForm.link} onChange={e => setBannerForm({...bannerForm, link: e.target.value})} className="input-field" placeholder="/products" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Background Color</label>
                <select value={bannerForm.bg} onChange={e => setBannerForm({...bannerForm, bg: e.target.value})} className="input-field">
                  {BG_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                {/* Preview swatch */}
                <div className="mt-2 h-8 rounded-lg" style={{ background: bannerForm.bg }} />
                <p className="text-xs text-slate-400 mt-1">Used when no image is set</p>
              </div>
              <ImageUploadField
                label="Background Image (optional — overrides color)"
                value={bannerForm.image_url ?? ""}
                onChange={(url) => setBannerForm({...bannerForm, image_url: url})}
                placeholder="https://images.unsplash.com/..."
              />
              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1 py-2.5">
                  {editingBannerId ? "Update Banner" : "Add Banner"}
                </button>
                <button type="button" onClick={() => setShowBannerForm(false)} className="btn-secondary px-6 py-2.5">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Category Modal */}
      {showCategoryForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">{editingCategoryId ? "Edit Category" : "Add Category"}</h2>
              <button onClick={() => setShowCategoryForm(false)} className="text-slate-400 hover:text-slate-700">
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category Name *</label>
                <input
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="input-field"
                  placeholder="Electronics"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Slug *</label>
                <input
                  required
                  value={categoryForm.slug}
                  onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
                  className="input-field"
                  placeholder="electronics"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  className="input-field h-20 resize-none"
                  placeholder="Category description..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary flex-1 py-2.5">
                  {editingCategoryId ? "Update Category" : "Create Category"}
                </button>
                <button type="button" onClick={() => setShowCategoryForm(false)} className="btn-secondary px-6 py-2.5">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

