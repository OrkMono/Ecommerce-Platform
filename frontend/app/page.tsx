"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Dumbbell,
  Home,
  Shirt,
  Smartphone,
  Sparkles,
} from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { productsApi, cartApi } from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { useTranslation } from "@/lib/useTranslation";
import { getBanners, type BannerSlide, BANNERS_CHANGED_EVENT, DEFAULT_BANNERS } from "@/lib/banners";
import type { Product, Category } from "@/types";

const CATEGORY_ICON_BY_SLUG: Record<string, typeof Smartphone> = {
  electronics: Smartphone,
  clothing: Shirt,
  books: BookOpen,
  "home-kitchen": Home,
  sports: Dumbbell,
};

function SectionListSkeleton() {
  return (
    <ul className="mt-3 space-y-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <li key={index} className="h-8 animate-pulse rounded-lg bg-slate-100" />
      ))}
    </ul>
  );
}

export default function HomePage() {
  const t = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);
  const [banners, setBanners] = useState<BannerSlide[]>(DEFAULT_BANNERS);

  // Reload banners when admin makes changes
  useEffect(() => {
    // Read localStorage only after mount to keep server/client first paint identical.
    setBanners(getBanners());

    const onBannersChange = () => {
      setBanners(getBanners());
      setHeroIndex(0);
    };
    window.addEventListener(BANNERS_CHANGED_EVENT, onBannersChange);
    return () => window.removeEventListener(BANNERS_CHANGED_EVENT, onBannersChange);
  }, []);

  useEffect(() => {
    Promise.all([
      productsApi.getAll({ limit: 8 }),
      productsApi.getCategories(),
    ])
      .then(([productsData, categoriesData]) => {
        setProducts(productsData as Product[]);
        setCategories(categoriesData as Category[]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));

    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % Math.max(1, banners.length));
    }, 4000);
    return () => clearInterval(interval);
  }, [banners.length]);

  const handleAddToCart = async (productId: number) => {
    if (!isLoggedIn()) {
      window.location.href = "/auth/login";
      return;
    }
    try {
      await cartApi.add(productId, 1);
      alert(t.addToCart + "!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const slide = banners[heroIndex] ?? banners[0];
  // Build inline background style: image takes priority over gradient
  const slideBgStyle: React.CSSProperties = slide?.image_url
    ? {
        backgroundImage: `url(${slide.image_url})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : { background: slide?.bg ?? "linear-gradient(to right, #1d9bf0, #06b6d4, #1f2a44)" };
  const topRated = [...products]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 4);
  const valuePicks = [...products]
    .sort((a, b) => a.price - b.price)
    .slice(0, 4);
  const trending = products.slice(0, 4);

  return (
    <div className="bg-transparent">
      <section className="mx-auto mt-4 max-w-7xl px-4">
        <div
          className="relative overflow-hidden rounded-3xl px-6 py-12 text-white shadow-xl transition-all duration-700 md:px-10"
          style={slideBgStyle}
        >
          {/* Dark overlay when using an image for text readability */}
          {slide?.image_url && (
            <div className="absolute inset-0 bg-black/45 rounded-3xl" />
          )}
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-[-60px] left-[-40px] h-56 w-56 rounded-full bg-cyan-300/20 blur-2xl" />

          <div className="relative grid items-end gap-8 md:grid-cols-[2fr_1fr]">
            <div>
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold">
                <Sparkles size={14} /> curated storefront
              </p>
              <h1 className="mb-3 max-w-2xl font-[var(--font-heading)] text-3xl font-bold leading-tight md:text-5xl">{slide.title}</h1>
              <p className="mb-6 max-w-2xl text-base text-white/90 md:text-lg">{slide.subtitle}</p>
              <Link href={slide?.link ?? "/products"} className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-bold text-shopwave-navy transition-colors hover:bg-cyan-50">
                {slide?.cta} <ArrowRight size={18} />
              </Link>

              <div className="mt-8 flex gap-2">
                {banners.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setHeroIndex(i)}
                    className={`h-2.5 rounded-full transition-all ${i === heroIndex ? "w-8 bg-white" : "w-2.5 bg-white/50"}`}
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-1">
              <Link href="/products?sort_by=created_at&sort_order=desc" className="rounded-xl border border-white/25 bg-white/10 p-4 backdrop-blur hover:bg-white/20">
                <p className="text-xs uppercase tracking-wide text-cyan-100">fresh drops</p>
                <p className="mt-1 text-base font-semibold">{t.newArrivals}</p>
              </Link>
              <Link href="/products?sort_by=total_reviews&sort_order=desc" className="rounded-xl border border-white/25 bg-white/10 p-4 backdrop-blur hover:bg-white/20">
                <p className="text-xs uppercase tracking-wide text-cyan-100">community picks</p>
                <p className="mt-1 text-base font-semibold">{t.bestSellers}</p>
              </Link>
              <Link href="/cart" className="rounded-xl border border-white/25 bg-white/10 p-4 backdrop-blur hover:bg-white/20">
                <p className="text-xs uppercase tracking-wide text-cyan-100">fast checkout</p>
                <p className="mt-1 text-base font-semibold">{t.proceedToCheckout}</p>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-[var(--font-heading)] text-2xl font-bold text-slate-800">{t.shopByCategory}</h2>
          <Link href="/products" className="text-sm font-semibold text-shopwave-sky hover:text-shopwave-skyDeep">{t.seeAll}</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {loading
            ? Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="card p-4">
                  <div className="text-center">
                    <div className="mx-auto mb-2 h-11 w-11 animate-pulse rounded-full bg-slate-100" />
                    <div className="mx-auto h-4 w-20 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
              ))
            : categories.map((cat) => {
                const Icon = CATEGORY_ICON_BY_SLUG[cat.slug] || Sparkles;
                return (
                  <Link
                    key={cat.id}
                    href={`/products?category_id=${cat.id}`}
                    className="card group cursor-pointer p-4"
                  >
                    <div className="text-center">
                      <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-cyan-100 text-shopwave-sky transition-colors group-hover:bg-cyan-200">
                        <Icon size={20} />
                      </div>
                      <h3 className="text-sm font-semibold text-slate-800">{cat.name}</h3>
                    </div>
                  </Link>
                );
              })}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-4 pb-6 md:grid-cols-3">
        <article className="card p-4">
          <h3 className="font-[var(--font-heading)] text-lg font-semibold text-slate-800">Top rated this week</h3>
          {loading ? (
            <SectionListSkeleton />
          ) : (
            <ul className="mt-3 space-y-2">
              {topRated.map((item) => (
                <li key={`top-${item.id}`}>
                  <Link href={`/products/${item.id}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100">
                    <span className="line-clamp-1">{item.name}</span>
                    <span className="font-semibold text-shopwave-sky">{item.rating.toFixed(1)}★</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="card p-4">
          <h3 className="font-[var(--font-heading)] text-lg font-semibold text-slate-800">Value picks under budget</h3>
          {loading ? (
            <SectionListSkeleton />
          ) : (
            <ul className="mt-3 space-y-2">
              {valuePicks.map((item) => (
                <li key={`value-${item.id}`}>
                  <Link href={`/products/${item.id}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100">
                    <span className="line-clamp-1">{item.name}</span>
                    <span className="font-semibold text-teal-600">${item.price.toFixed(2)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="card p-4">
          <h3 className="font-[var(--font-heading)] text-lg font-semibold text-slate-800">Trending now</h3>
          {loading ? (
            <SectionListSkeleton />
          ) : (
            <ul className="mt-3 space-y-2">
              {trending.map((item) => (
                <li key={`trend-${item.id}`}>
                  <Link href={`/products/${item.id}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100">
                    <span className="line-clamp-1">{item.name}</span>
                    <span className="font-semibold text-slate-500">#{item.id}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16">
        <div className="mb-4 flex items-center justify-between border-b border-slate-300 pb-4">
          <h2 className="font-[var(--font-heading)] text-2xl font-bold text-slate-800">{t.recommendedForYou}</h2>
          <Link href="/products" className="flex items-center gap-1 text-sm font-semibold text-shopwave-sky hover:text-shopwave-skyDeep">
            {t.seeAll} <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-white/80" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
