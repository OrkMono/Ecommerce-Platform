"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, ChevronDown, ChevronUp } from "lucide-react";
import { ordersApi } from "@/lib/api";
import { isLoggedIn } from "@/lib/auth";
import { useTranslation } from "@/lib/useTranslation";
import type { Order, OrderStatus } from "@/types";

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-700",
  paid: "bg-blue-100 text-blue-700",
  shipped: "bg-cyan-100 text-cyan-800",
  delivered: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

function formatUtcDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 10);
}

function OrderCard({ order }: { order: Order }) {
  const t = useTranslation();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <p className="text-xs text-slate-400 mb-0.5">{t.orderNumber(order.id)}</p>
          <p className="text-sm text-slate-500">{formatUtcDate(order.created_at)}</p>
        </div>

        <span className={`text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wide ${STATUS_STYLES[order.status]}`}>
          {order.status}
        </span>

        <div className="text-right">
          <p className="text-xs text-slate-400">{t.total_}</p>
          <p className="text-lg font-bold text-slate-900">${order.total_price.toFixed(2)}</p>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="text-slate-500 hover:text-slate-800 flex items-center gap-1 text-sm"
        >
          {expanded ? t.hideItems : t.items(order.items.length)}
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-slate-100 divide-y divide-slate-50">
          {order.items.map((item) => (
            <div key={item.product_id} className="flex items-center justify-between px-5 py-3 text-sm">
              <div>
                <p className="font-medium text-slate-700">{item.product_name}</p>
                <p className="text-slate-400 text-xs">{t.qty}: {item.quantity} × ${item.unit_price.toFixed(2)}</p>
              </div>
              <span className="font-semibold">${item.subtotal.toFixed(2)}</span>
            </div>
          ))}
          <div className="px-5 py-3 text-xs text-slate-400">
            📦 {t.shippingTo}: {order.shipping_address}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const t = useTranslation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoggedIn()) { window.location.href = "/auth/login"; return; }

    ordersApi.getUserOrders()
      .then((data: any) => setOrders(data.orders))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-20 text-slate-400">{t.loadingOrders}</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-8">{t.yourOrders}</h1>

      {orders.length === 0 ? (
        <div className="text-center py-24">
          <Package size={64} className="mx-auto text-slate-200 mb-4" />
          <h2 className="text-xl font-bold text-slate-600 mb-2">{t.noOrdersYet}</h2>
          <p className="text-slate-400 mb-8">{t.noOrdersHint}</p>
          <Link href="/products" className="btn-primary px-8 py-3">{t.startShopping}</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}

