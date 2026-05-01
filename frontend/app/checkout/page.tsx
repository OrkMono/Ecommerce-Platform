"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Lock, CheckCircle } from "lucide-react";
import { ordersApi, cartApi } from "@/lib/api";
import { isLoggedIn, getUser } from "@/lib/auth";
import { useTranslation } from "@/lib/useTranslation";
import { useCurrency } from "@/lib/useCurrency";
import { getCountryFromRegion } from "@/lib/preferences";
import type { Cart } from "@/types";

type Step = "shipping" | "payment" | "confirmation";

export default function CheckoutPage() {
  const t = useTranslation();
  const { format } = useCurrency();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<Step>("shipping");
  const [cart, setCart] = useState<Cart | null>(null);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "cod">("cod");
  const confirmedSessionRef = useRef<string | null>(null);

  const [shippingForm, setShippingForm] = useState({
    full_name: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    country: "Cambodia",
  });

  useEffect(() => {
    if (!isLoggedIn()) { router.push("/auth/login"); return; }

    // Admin accounts are management-only and cannot place customer orders.
    if (getUser()?.is_admin) {
      setCheckoutError("Admin accounts cannot place customer orders. Please use a customer account.");
      return;
    }

    cartApi.get().then((data) => setCart(data as Cart)).catch(console.error);
  }, [router]);

  useEffect(() => {
    // Apply location-derived country only after mount to avoid hydration mismatch.
    setShippingForm((prev) => {
      if (prev.country && prev.country !== "Cambodia") return prev;
      return { ...prev, country: getCountryFromRegion() };
    });
  }, []);

  useEffect(() => {
    const paid = searchParams.get("paid");
    const sessionId = searchParams.get("session_id");
    const canceled = searchParams.get("canceled");

    if (canceled) {
      setCheckoutError("Payment was canceled. You can choose another payment method.");
      setStep("payment");
      return;
    }

    if (paid === "1" && sessionId && confirmedSessionRef.current !== sessionId) {
      confirmedSessionRef.current = sessionId;
      setLoading(true);
      ordersApi
        .confirmPayment(sessionId)
        .then((order) => {
          const result = order as { id: number };
          setOrderId(result.id);
          setStep("confirmation");
        })
        .catch((err: any) => setCheckoutError(err.message))
        .finally(() => setLoading(false));
    }
  }, [searchParams]);

  const handleShippingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep("payment");
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart) return;
    setLoading(true);
    setCheckoutError("");

    // Build shipping address string from form fields
    const address = `${shippingForm.full_name}, ${shippingForm.address}, ${shippingForm.city}, ${shippingForm.state} ${shippingForm.zip}, ${shippingForm.country}`;

    try {
      if (paymentMethod === "stripe") {
        const session = await ordersApi.createCheckoutSession(address) as { checkout_url: string };
        window.location.href = session.checkout_url;
        return;
      }

      // Cash on delivery fallback
      const order = await ordersApi.create(address) as any;
      setOrderId(order.id);
      setStep("confirmation");
    } catch (err: any) {
      setCheckoutError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const totalUsd = cart
    ? cart.total_price + (cart.total_price >= 50 ? 0 : 5.99) + cart.total_price * 0.08
    : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {checkoutError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {checkoutError}
        </div>
      )}

      {/* Progress steps */}
      <div className="flex items-center justify-center gap-2 mb-10">
        {(["shipping", "payment", "confirmation"] as Step[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${step === s || (s === "confirmation" && step === "confirmation") ? "bg-cyan-600 text-white" : "bg-slate-200 text-slate-500"}`}>
              {i + 1}
            </div>
              <span className="text-sm hidden sm:inline">{s === "shipping" ? t.shippingAddress : s === "payment" ? t.payment : t.confirmation}</span>
            {i < 2 && <div className="w-12 h-0.5 bg-slate-200 mx-1" />}
          </div>
        ))}
      </div>

      {/* ── STEP 1: Shipping ─────────────────────────── */}
      {step === "shipping" && (
        <div className="card p-8 max-w-xl mx-auto">
            <h2 className="text-xl font-bold mb-6">{t.shippingAddress}</h2>
          <form onSubmit={handleShippingSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t.fullName}</label>
              <input required value={shippingForm.full_name} onChange={e => setShippingForm({...shippingForm, full_name: e.target.value})} className="input-field" placeholder="John Doe" />
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">{t.streetAddress}</label>
              <input required value={shippingForm.address} onChange={e => setShippingForm({...shippingForm, address: e.target.value})} className="input-field" placeholder="123 Main Street" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t.city}</label>
                <input required value={shippingForm.city} onChange={e => setShippingForm({...shippingForm, city: e.target.value})} className="input-field" placeholder="Springfield" />
              </div>
              <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t.state}</label>
                <input required value={shippingForm.state} onChange={e => setShippingForm({...shippingForm, state: e.target.value})} className="input-field" placeholder="IL" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t.zipCode}</label>
                <input required value={shippingForm.zip} onChange={e => setShippingForm({...shippingForm, zip: e.target.value})} className="input-field" placeholder="62701" />
              </div>
              <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{t.country}</label>
                <input required value={shippingForm.country} onChange={e => setShippingForm({...shippingForm, country: e.target.value})} className="input-field" placeholder="United States" />
              </div>
            </div>
              <button type="submit" className="btn-primary w-full py-3 mt-2">{t.continueToPayment}</button>
          </form>
        </div>
      )}

      {/* ── STEP 2: Payment ──────────────────────────── */}
      {step === "payment" && (
        <div className="grid md:grid-cols-2 gap-8">
          <div className="card p-8">
            <div className="flex items-center gap-2 mb-6">
              <Lock size={18} className="text-emerald-500" />
                <h2 className="text-xl font-bold">{t.secureCheckout}</h2>
            </div>
            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Choose payment method</label>
                <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                  <input
                    type="radio"
                    checked={paymentMethod === "stripe"}
                    onChange={() => setPaymentMethod("stripe")}
                  />
                  <span className="text-sm text-slate-700">Pay by Card (Stripe Checkout)</span>
                </label>
                <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                  <input
                    type="radio"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                  />
                  <span className="text-sm text-slate-700">Cash on Delivery</span>
                </label>
              </div>

              <button type="submit" disabled={loading} className="btn-accent w-full py-3 mt-2 flex items-center justify-center gap-2">
                <CreditCard size={18} />
                {loading
                  ? t.processing
                  : paymentMethod === "stripe"
                    ? `Continue to Stripe (${format(totalUsd)})`
                    : `Place Order (${format(totalUsd)})`}
              </button>
              <button type="button" onClick={() => setStep("shipping")} className="btn-secondary w-full py-2 text-sm">
                  ← {t.shippingAddress}
              </button>
            </form>
            <p className="text-xs text-slate-400 text-center mt-4">Secure checkout powered by Stripe or Cash on Delivery.</p>
          </div>

          {/* Order summary sidebar */}
          <div className="card p-6 h-fit">
            <h3 className="font-bold text-slate-800 mb-4">{t.orderSummary}</h3>
            {cart?.items.slice(0, 3).map(item => (
              <div key={item.id} className="flex justify-between text-sm py-2 border-b border-slate-50">
                <span className="text-slate-600 line-clamp-1">{item.product.name} × {item.quantity}</span>
                <span className="font-medium">{format(item.product.price * item.quantity)}</span>
              </div>
            ))}
            <div className="flex justify-between font-bold text-lg pt-4 mt-2">
              <span>{t.orderTotal}</span>
              <span>{format(totalUsd)}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── STEP 3: Confirmation ─────────────────────── */}
      {step === "confirmation" && (
        <div className="card p-12 max-w-lg mx-auto text-center">
          <CheckCircle size={64} className="text-emerald-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-800 mb-2">{t.orderConfirmed}</h2>
            <p className="text-slate-500 mb-2">{t.orderConfirmedSubtitle}</p>
            <p className="text-slate-400 text-sm mb-8">{t.orderNumber_(orderId)}</p>
          <div className="flex gap-3 justify-center">
              <a href="/orders" className="btn-primary px-6 py-2">{t.viewOrders}</a>
              <a href="/products" className="btn-secondary px-6 py-2">{t.backToShopping}</a>
          </div>
        </div>
      )}
    </div>
  );
}

