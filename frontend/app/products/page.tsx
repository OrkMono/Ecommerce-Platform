"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { productsApi, cartApi } from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { useTranslation } from "@/lib/useTranslation";
import type { Product, Category } from "@/types";

function ProductsContent() {
  const t = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("search") || "";
  const categoryId = searchParams.get("category_id");
  const minPriceParam = searchParams.get("min_price");
  const maxPriceParam = searchParams.get("max_price");
  const minRatingParam = searchParams.get("min_rating");
  const inStockOnly = searchParams.get("in_stock_only") === "true";
  const sortBy = searchParams.get("sort_by") || "created_at";
  const sortOrder = searchParams.get("sort_order") || "desc";
  const pageParam = Number(searchParams.get("page") || "1");
  const limitParam = Number(searchParams.get("limit") || "12");

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dealProducts, setDealProducts] = useState<Product[]>([]);
  const [draftMinPrice, setDraftMinPrice] = useState(0);
  const [draftMaxPrice, setDraftMaxPrice] = useState(6000);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const selectedCategory = categoryId ? Number(categoryId) : undefined;
  const minPrice = minPriceParam ? Number(minPriceParam) : undefined;
  const maxPrice = maxPriceParam ? Number(maxPriceParam) : undefined;
  const minRating = minRatingParam ? Number(minRatingParam) : undefined;
  const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? limitParam : 12;
  const skip = (page - 1) * limit;

  useEffect(() => {
    setDraftMinPrice(minPrice ?? 0);
    setDraftMaxPrice(maxPrice ?? 6000);
  }, [minPrice, maxPrice]);

  // Fetch top-rated deal products once
  useEffect(() => {
    productsApi
      .getAll({ sort_by: "rating", sort_order: "desc", limit: 4 })
      .then((items) => setDealProducts(items as Product[]))
      .catch(() => setDealProducts([]));
  }, []);

  const updateFilters = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (!value) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    router.push(`/products?${params.toString()}`);
  };

  // Fetch products + categories whenever filters change
  useEffect(() => {
    setLoading(true);
    Promise.all([
      productsApi.getAllWithMeta({
        search: searchQuery || undefined,
        category_id: selectedCategory,
        min_price: minPrice,
        max_price: maxPrice,
        min_rating: minRating,
        in_stock_only: inStockOnly,
        sort_by: sortBy as "created_at" | "price" | "rating" | "name" | "total_reviews",
        sort_order: sortOrder as "asc" | "desc",
        skip,
        limit,
      }),
      productsApi.getCategories(),
    ])
      .then(([prods, cats]) => {
        setProducts(prods.items as Product[]);
        setTotalCount(prods.total_count || 0);
        setCategories(cats as Category[]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [searchQuery, selectedCategory, minPrice, maxPrice, minRating, inStockOnly, sortBy, sortOrder, skip, limit]);

  const selectedCategoryName = categories.find((c) => c.id === selectedCategory)?.name;

  const handleAddToCart = async (productId: number) => {
    if (!isLoggedIn()) { window.location.href = "/auth/login"; return; }
    try {
      await cartApi.add(productId, 1);
      alert(t.addToCart + "!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const hasNextPage = page < totalPages;
  const startItem = products.length ? skip + 1 : 0;
  const endItem = skip + products.length;

  const visiblePages = Array.from(
    new Set(
      [page - 2, page - 1, page, page + 1, page + 2]
        .filter((p) => p >= 1 && p <= totalPages)
        .concat(hasNextPage && page + 3 <= totalPages ? [page + 3] : [])
    )
  );

  const activeFilterChips: Array<{ label: string; onRemove: () => void }> = [];
  if (selectedCategoryName) {
    activeFilterChips.push({
      label: `Category: ${selectedCategoryName}`,
      onRemove: () => updateFilters({ category_id: undefined, page: "1" }),
    });
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    const minLabel = minPrice !== undefined ? `$${minPrice}` : "$0";
    const maxLabel = maxPrice !== undefined ? `$${maxPrice}` : "$6000";
    activeFilterChips.push({
      label: `Price: ${minLabel} - ${maxLabel}`,
      onRemove: () => updateFilters({ min_price: undefined, max_price: undefined, page: "1" }),
    });
  }
  if (minRating !== undefined) {
    activeFilterChips.push({
      label: `Rating: ${minRating}★ & up`,
      onRemove: () => updateFilters({ min_rating: undefined, page: "1" }),
    });
  }
  if (inStockOnly) {
    activeFilterChips.push({
      label: "In stock only",
      onRemove: () => updateFilters({ in_stock_only: undefined, page: "1" }),
    });
  }

  const renderFilters = () => (
    <>
        <h3 className="font-semibold text-slate-700 mb-3">{t.categories}</h3>
      <ul className="space-y-2 text-sm">
        <li>
          <button
            onClick={() => updateFilters({ category_id: undefined, page: "1" })}
            className={`w-full rounded px-2 py-1 text-left ${!selectedCategory ? "bg-cyan-100 text-cyan-700 font-medium" : "text-gray-600 hover:bg-gray-100"}`}
          >
              {t.allCategories}
          </button>
        </li>
        {categories.map((cat) => (
          <li key={cat.id}>
            <button
              onClick={() => updateFilters({ category_id: String(cat.id), page: "1" })}
              className={`w-full rounded px-2 py-1 text-left ${selectedCategory === cat.id ? "bg-cyan-100 text-cyan-700 font-medium" : "text-gray-600 hover:bg-gray-100"}`}
            >
              {cat.name}
            </button>
          </li>
        ))}
      </ul>

      <hr className="my-4 border-slate-100" />

  <h3 className="font-semibold text-slate-700 mb-3">{t.priceRange}</h3>
      <div className="space-y-3 text-sm">
        <div>
          <label className="block text-xs text-slate-500 mb-1">Min: ${draftMinPrice}</label>
          <input
            type="range"
            min={0}
            max={6000}
            step={10}
            value={draftMinPrice}
            onChange={(e) => {
              const value = Number(e.target.value);
              setDraftMinPrice(Math.min(value, draftMaxPrice));
            }}
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">Max: ${draftMaxPrice}</label>
          <input
            type="range"
            min={0}
            max={6000}
            step={10}
            value={draftMaxPrice}
            onChange={(e) => {
              const value = Number(e.target.value);
              setDraftMaxPrice(Math.max(value, draftMinPrice));
            }}
            className="w-full"
          />
        </div>

        <button
          onClick={() =>
            updateFilters({
              min_price: draftMinPrice > 0 ? String(draftMinPrice) : undefined,
              max_price: draftMaxPrice < 6000 ? String(draftMaxPrice) : undefined,
              page: "1",
            })
          }
          className="w-full rounded bg-shopwave-sky py-1.5 text-xs font-bold text-white hover:bg-shopwave-skyDeep"
        >
            {t.applyPriceFilter}
        </button>
      </div>

      <hr className="my-4 border-slate-100" />

      <h3 className="font-semibold text-slate-700 mb-3">{t.customerReviews}</h3>
      <select
        value={minRating ?? ""}
        onChange={(e) =>
          updateFilters({
            min_rating: e.target.value ? e.target.value : undefined,
            page: "1",
          })
        }
        className="w-full border border-gray-300 rounded px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-cyan-400"
      >
        <option value="">{t.allRatings}</option>
        <option value="4.5">4.5★ & up</option>
        <option value="4">4★ & up</option>
        <option value="3.5">3.5★ & up</option>
        <option value="3">3★ & up</option>
      </select>

      <div className="mt-4">
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateFilters({ in_stock_only: e.target.checked ? "true" : undefined, page: "1" })}
          />
            {t.inStockOnly}
        </label>
      </div>

      <button
        onClick={() =>
          updateFilters({
            category_id: undefined,
            min_price: undefined,
            max_price: undefined,
            min_rating: undefined,
            in_stock_only: undefined,
            page: "1",
          })
        }
        className="mt-4 w-full text-xs text-cyan-700 hover:text-cyan-800 font-semibold"
      >
          {t.clearAllFilters}
      </button>
    </>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <nav className="mb-3 text-xs text-slate-500">
        <ol className="flex items-center gap-1">
          <li>
            <Link href="/" className="hover:text-slate-700">Home</Link>
          </li>
          <li>/</li>
          <li>
            <Link href="/products" className="hover:text-slate-700">{t.allProducts}</Link>
          </li>
          {selectedCategoryName && (
            <>
              <li>/</li>
              <li className="text-slate-700">{selectedCategoryName}</li>
            </>
          )}
          {searchQuery && (
            <>
              <li>/</li>
              <li className="text-slate-700">"{searchQuery}"</li>
            </>
          )}
        </ol>
      </nav>

      {/* Page heading */}
      <h1 className="mb-2 font-[var(--font-heading)] text-2xl font-bold text-slate-800">
        {searchQuery
            ? t.resultsFor(searchQuery)
          : selectedCategoryName
            ? `${selectedCategoryName}`
              : t.allProducts}
      </h1>


      <div className="flex items-center justify-between gap-3 mb-4">
        <button
          onClick={() => setMobileFiltersOpen(true)}
          className="inline-flex items-center gap-2 rounded border border-slate-300 bg-white px-3 py-2 text-sm text-black hover:bg-slate-50 md:hidden"
        >
           <SlidersHorizontal size={16} /> {t.filters}
        </button>

          <p className="hidden text-xs text-gray-600 sm:block">{t.sortBy}</p>
      </div>

      {activeFilterChips.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white/90 p-3">
          {activeFilterChips.map((chip) => (
            <button
              key={chip.label}
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-gray-700 hover:bg-slate-200"
            >
              {chip.label}
              <X size={12} />
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-8">
        {/* ── Sidebar Filters ─────────────────────── */}
        <aside className="sticky top-28 hidden h-fit w-52 shrink-0 md:block">
          <div className="rounded-2xl border border-slate-200 bg-white/90 p-4">
            {renderFilters()}
          </div>
        </aside>

        {/* ── Product Grid ─────────────────────────── */}
        <div className="flex-1">
          <div className="flex justify-end mb-4">
            <select
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [nextSortBy, nextSortOrder] = e.target.value.split(":");
                updateFilters({ sort_by: nextSortBy, sort_order: nextSortOrder, page: "1" });
              }}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-cyan-300"
              aria-label="Sort products"
            >
              <option value="created_at:desc">Newest arrivals</option>
              <option value="price:asc">{t.priceLowHigh}</option>
              <option value="price:desc">{t.priceHighLow}</option>
              <option value="rating:desc">{t.highestRated}</option>
              <option value="total_reviews:desc">{t.mostReviews}</option>
              <option value="name:asc">{t.nameAZ}</option>
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="bg-white rounded h-64 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded p-20 text-center text-gray-400">
              <p className="text-5xl mb-4">🔍</p>
                <p className="text-xl font-medium">{t.noProductsFound}</p>
                <p className="text-sm mt-2">{t.tryAdjustingFilters}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {products.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} />
              ))}

              {products.length > 8 && dealProducts.length > 0 && (
                <div className="col-span-2 md:col-span-4 lg:col-span-5 my-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-amber-600">Deal of the Day</span>
                      <h3 className="text-base font-bold text-slate-800">Top Picks for You</h3>
                    </div>
                    <Link href="/products?sort_by=rating&sort_order=desc" className="text-sm text-shopwave-sky hover:underline">
                      See all deals →
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {dealProducts.map((dp) => (
                      <Link
                        key={dp.id}
                        href={`/products/${dp.id}`}
                        className="group rounded-xl border border-white bg-white p-2 transition-shadow hover:shadow-md"
                      >
                        <div className="mb-2 aspect-square overflow-hidden rounded-lg bg-slate-100">
                          {dp.image_url ? (
                            <img
                              src={dp.image_url}
                              alt={dp.name}
                              className="h-full w-full object-cover transition-transform group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-3xl text-slate-300">🛍️</div>
                          )}
                        </div>
                        <p className="line-clamp-2 text-xs font-semibold text-slate-700">{dp.name}</p>
                        <p className="mt-0.5 text-sm font-bold text-shopwave-sky">${dp.price.toFixed(2)}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {products.slice(8).map((product) => (
                <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} />
              ))}
            </div>
          )}

          {!loading && products.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white/90 p-4">
              <button
                onClick={() => updateFilters({ page: String(page - 1) })}
                disabled={page <= 1}
                className="px-4 py-2 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                 {t.previous}
              </button>

              <div className="flex items-center gap-2">
                {visiblePages.map((p) => (
                  <button
                    key={p}
                    onClick={() => updateFilters({ page: String(p) })}
                    className={`h-8 w-8 rounded text-sm transition-colors ${
                      p === page
                        ? "bg-shopwave-sky text-white"
                        : "border border-gray-300 bg-white text-gray-700 hover:border-cyan-400"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <button
                onClick={() => updateFilters({ page: String(page + 1) })}
                disabled={page >= totalPages}
                className="btn-secondary px-4 py-2 text-sm disabled:opacity-40"
              >
                 {t.next}
              </button>
            </div>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/40" onClick={() => setMobileFiltersOpen(false)}>
          <div className="absolute right-0 top-0 h-full w-[85%] max-w-sm bg-white shadow-xl p-4 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-slate-800">{t.filters}</h2>
              <button onClick={() => setMobileFiltersOpen(false)} className="text-slate-500">
                <X size={20} />
              </button>
            </div>
            {renderFilters()}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="text-center py-20">Loading products...</div>}>
      <ProductsContent />
    </Suspense>
  );
}

