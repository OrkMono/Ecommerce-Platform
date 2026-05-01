"use client";
// app/cart/page.tsx — Shopping Cart Page

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { cartApi } from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { useTranslation } from "@/lib/useTranslation";
import { useCurrency } from "@/lib/useCurrency";
import type { Cart, CartItem } from "@/types";

export default function CartPage() {
  const t = useTranslation();
  const { format } = useCurrency();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Redirect to login if not authenticated
    if (!isLoggedIn()) { window.location.href = "/auth/login"; return; }

    cartApi.get()
      .then((data) => setCart(data as Cart))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (itemId: number) => {
    try {
      const updated = await cartApi.remove(itemId);
      setCart(updated as Cart);
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) return <div className="text-center py-20 text-slate-400">{t.loadingCart}</div>;

  // Empty cart state
  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <ShoppingBag size={64} className="mx-auto text-slate-300 mb-4" />
        <h2 className="text-2xl font-bold text-slate-700 mb-2">{t.cartEmpty}</h2>
        <p className="text-slate-500 mb-8">{t.cartEmptyHint}</p>
        <Link href="/products" className="btn-primary px-8 py-3">{t.browseProducts}</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-8">
        {t.shoppingCart} <span className="text-slate-400 font-normal text-lg">({t.items(cart.item_count)})</span>
      </h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* ── Cart Items ─────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-4">
          {cart.items.map((item: CartItem) => (
            <div key={item.id} className="card p-4 flex gap-4">
              {/* Product thumbnail */}
              <Link href={`/products/${item.product.id}`} className="shrink-0">
                <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-slate-100">
                  <Image
                    src={item.product.image_url || `https://picsum.photos/seed/${item.product.id}/200/200`}
                    alt={item.product.name}
                    fill
                    className="object-cover"
                  />
                </div>
              </Link>

              {/* Item details */}
              <div className="flex-1 min-w-0">
                <Link href={`/products/${item.product.id}`}>
                  <h3 className="font-semibold text-slate-800 hover:text-cyan-700 transition-colors line-clamp-2">
                    {item.product.name}
                  </h3>
                </Link>
                {item.product.category && (
                  <p className="text-xs text-slate-400 mt-0.5">{item.product.category.name}</p>
                )}
                <p className="text-cyan-700 font-bold mt-2">{format(item.product.price)} {t.each}</p>
              </div>

              {/* Quantity + Remove */}
              <div className="shrink-0 flex flex-col items-end gap-2">
                <button
                  onClick={() => handleRemove(item.id)}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                  aria-label="Remove item"
                >
                  <Trash2 size={18} />
                </button>
                <span className="text-sm text-slate-600">{t.qty}: {item.quantity}</span>
                <span className="font-bold text-slate-900">
                  {format(item.product.price * item.quantity)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* ── Order Summary ──────────────────────────────── */}
        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-24">
            <h2 className="text-lg font-bold text-slate-800 mb-4">{t.orderSummary}</h2>

            <div className="space-y-3 text-sm border-b border-slate-100 pb-4 mb-4">
              <div className="flex justify-between text-slate-600">
                <span>{t.subtotal} ({t.items(cart.item_count)})</span>
                <span>{format(cart.total_price)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t.shipping}</span>
                <span className="text-emerald-600">
                  {cart.total_price >= 50 ? t.free : format(5.99)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t.tax}</span>
                <span>{format(cart.total_price * 0.08)}</span>
              </div>
            </div>

            <div className="flex justify-between font-bold text-lg mb-6">
              <span>{t.total}</span>
              <span>{format(cart.total_price + (cart.total_price >= 50 ? 0 : 5.99) + cart.total_price * 0.08)}</span>
            </div>

            <Link
              href="/checkout"
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base"
            >
              {t.proceedToCheckout} <ArrowRight size={18} />
            </Link>

            <Link href="/products" className="block text-center text-sm text-cyan-700 hover:underline mt-3">
              {t.continueShopping}
            </Link>

            {/* Free shipping progress */}
            {cart.total_price < 50 && (
              <div className="mt-4 p-3 bg-amber-50 rounded-lg text-xs text-amber-700">
                {t.freeShippingHint((50 - cart.total_price).toFixed(2))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

