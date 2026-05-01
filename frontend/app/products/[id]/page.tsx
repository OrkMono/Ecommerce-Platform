"use client";
// app/products/[id]/page.tsx — Product Detail Page
// Data flow: URL param id → GET /products/{id} → render details + Add to Cart button

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Star, ShoppingCart, ArrowLeft, Package, CheckCircle } from "lucide-react";
import { productsApi, cartApi } from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { useCurrency } from "@/lib/useCurrency";
import type { Product, ProductReview } from "@/types";

function formatUtcDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 10);
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { format } = useCurrency();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [imageSrc, setImageSrc] = useState("");
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSaving, setReviewSaving] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [id]);

  useEffect(() => {
    Promise.all([
      productsApi.getById(Number(id)),
      productsApi.getReviews(Number(id)),
    ])
      .then(([productData, reviewsData]) => {
        const p = productData as Product;
        setProduct(p);
        setImageSrc(p.image_url || `https://picsum.photos/seed/${p.id}/600/500`);
        setReviews(reviewsData as ProductReview[]);
      })
      .catch(() => router.push("/products"))
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleAddToCart = async () => {
    if (!isLoggedIn()) { router.push("/auth/login"); return; }
    setAdding(true);
    try {
      await cartApi.add(Number(id), quantity);
      router.push("/cart");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleBuyNow = async () => {
    if (!isLoggedIn()) { router.push("/auth/login"); return; }
    setAdding(true);
    try {
      await cartApi.add(Number(id), quantity);
      router.push("/checkout");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn()) {
      router.push("/auth/login");
      return;
    }

    setReviewSaving(true);
    try {
      await productsApi.saveReview(Number(id), {
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
      });

      const [updatedProduct, updatedReviews] = await Promise.all([
        productsApi.getById(Number(id)),
        productsApi.getReviews(Number(id)),
      ]);
      const p = updatedProduct as Product;
      setProduct(p);
      setReviews(updatedReviews as ProductReview[]);
      setReviewComment("");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setReviewSaving(false);
    }
  };

  if (loading) return (
    <div className="max-w-7xl mx-auto px-4 py-16 animate-pulse">
      <div className="grid md:grid-cols-2 gap-10">
        <div className="h-96 bg-slate-100 rounded-xl" />
        <div className="space-y-4">
          <div className="h-8 bg-slate-100 rounded w-3/4" />
          <div className="h-6 bg-slate-100 rounded w-1/4" />
          <div className="h-24 bg-slate-100 rounded" />
        </div>
      </div>
    </div>
  );

  if (!product) return null;

  const fallbackUrl = `https://picsum.photos/seed/${product.id}/600/500`;

  const stars = Array.from({ length: 5 }, (_, i) => i < Math.round(product.rating));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-slate-500 mb-6">
        <Link href="/" className="hover:text-indigo-600">Home</Link>
        <span>/</span>
        <Link href="/products" className="hover:text-indigo-600">Products</Link>
        {product.category && (
          <>
            <span>/</span>
            <span>{product.category.name}</span>
          </>
        )}
        <span>/</span>
        <span className="text-slate-800 font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-10">
        {/* ── Product Image ─────────────────────── */}
        <div className="relative h-96 md:h-[500px] bg-slate-100 rounded-2xl overflow-hidden">
          <Image
            src={imageSrc || fallbackUrl}
            alt={product.name}
            fill
            className="object-cover"
            onError={() => {
              if ((imageSrc || fallbackUrl) !== fallbackUrl) setImageSrc(fallbackUrl);
            }}
          />
        </div>

        {/* ── Product Info ──────────────────────── */}
        <div className="flex flex-col gap-4">
          {product.category && (
            <span className="text-indigo-600 text-sm font-semibold uppercase tracking-wide">
              {product.category.name}
            </span>
          )}

          <h1 className="text-3xl font-bold text-slate-900">{product.name}</h1>

          {/* Rating */}
          <div className="flex items-center gap-2">
            <div className="flex">
              {stars.map((filled, i) => (
                <Star key={i} size={18} className={filled ? "fill-amber-400 text-amber-400" : "text-slate-300"} />
              ))}
            </div>
            <span className="text-slate-500 text-sm">{product.rating.toFixed(1)} ({product.total_reviews} reviews)</span>
          </div>

          {/* Price */}
          <div className="text-4xl font-bold text-slate-900">{format(product.price)}</div>

          {/* Description */}
          {product.description && (
            <p className="text-slate-600 leading-relaxed">{product.description}</p>
          )}

          {/* Stock indicator */}
          <div className="flex items-center gap-2 text-sm">
            {product.stock > 0 ? (
              <>
                <CheckCircle size={16} className="text-emerald-500" />
                <span className="text-emerald-600 font-medium">In Stock</span>
                <span className="text-slate-400">({product.stock} available)</span>
              </>
            ) : (
              <>
                <Package size={16} className="text-red-400" />
                <span className="text-red-500 font-medium">Out of Stock</span>
              </>
            )}
          </div>

          {/* Quantity selector */}
          <div className="flex items-center gap-3">
            <label className="text-sm text-slate-600 font-medium">Quantity:</label>
            <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="px-3 py-2 hover:bg-slate-100 font-bold"
              >−</button>
              <span className="px-4 py-2 border-x border-slate-300 min-w-[3rem] text-center font-medium">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                className="px-3 py-2 hover:bg-slate-100 font-bold"
              >+</button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleAddToCart}
              disabled={product.stock === 0 || adding}
              className="flex-1 btn-primary flex items-center justify-center gap-2 py-3 text-base disabled:opacity-40"
            >
              <ShoppingCart size={20} />
              {adding ? "Adding..." : "Add to Cart"}
            </button>
            <button
              onClick={handleBuyNow}
              disabled={product.stock === 0 || adding}
              className="flex-1 btn-accent flex items-center justify-center gap-2 py-3 text-base disabled:opacity-40"
            >
              Buy Now
            </button>
          </div>

          <button onClick={() => router.back()} className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mt-2">
            <ArrowLeft size={16} /> Back to results
          </button>
        </div>
      </div>

      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-800 mb-3">Customer Reviews</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">No reviews yet. Be the first to review.</p>
          ) : (
            <div className="space-y-4 max-h-[380px] overflow-auto pr-1">
              {reviews.map((review) => (
                <article key={review.id} className="border-b border-slate-100 pb-3 last:border-b-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-800">{review.user_name}</p>
                    <span className="text-xs text-slate-400">{formatUtcDate(review.created_at)}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        size={14}
                        className={i < review.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                      />
                    ))}
                  </div>
                  {review.comment && <p className="mt-2 text-sm text-slate-600">{review.comment}</p>}
                </article>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSaveReview} className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-800 mb-3">Write a Review</h2>
          <label className="text-sm text-slate-600">Your rating</label>
          <div className="mt-2 flex items-center gap-1">
            {Array.from({ length: 5 }, (_, i) => (
              <button
                type="button"
                key={i}
                onClick={() => setReviewRating(i + 1)}
                className="p-0.5"
                aria-label={`Set rating to ${i + 1} stars`}
              >
                <Star
                  size={20}
                  className={i < reviewRating ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                />
              </button>
            ))}
          </div>

          <label className="mt-4 block text-sm text-slate-600">Your review</label>
          <textarea
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-300"
            rows={5}
            placeholder="Share your experience with this product"
          />

          <button
            type="submit"
            disabled={reviewSaving}
            className="mt-4 btn-primary px-5 py-2.5 disabled:opacity-50"
          >
            {reviewSaving ? "Saving..." : "Submit Review"}
          </button>
        </form>
      </section>
    </div>
  );
}
