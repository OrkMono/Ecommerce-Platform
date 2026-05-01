// components/Footer.tsx
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslation } from "@/lib/useTranslation";

export default function Footer() {
  const t = useTranslation();
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);
  return (
    <footer className="mt-16 bg-gradient-to-r from-shopwave-navy to-slate-900 text-gray-300" suppressHydrationWarning>
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-10 text-sm md:grid-cols-4">
        <div>
          <h4 className="mb-3 font-[var(--font-heading)] text-white font-semibold">KHshop</h4>
          <p className="text-xs leading-relaxed text-slate-300">{t.footerAbout}</p>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">{t.footerShop}</h4>
          <ul className="space-y-2">
            {["Electronics", "Clothing", "Books", "Sports"].map((c) => (
              <li key={c}><Link href={`/products?search=${c}`} className="hover:text-white transition-colors">{c}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">{t.footerAccount}</h4>
          <ul className="space-y-2">
            {([[t.signIn, "/auth/login"], [t.createAccountBtn, "/auth/register"], [t.orders, "/orders"], [t.cart, "/cart"]] as [string, string][]).map(([label, href]) => (
              <li key={href}><Link href={href} className="hover:text-white transition-colors">{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">{t.footerHelp}</h4>
          <ul className="space-y-2 text-slate-300">
            <li><a href="#" className="hover:text-white transition-colors">{t.footerShippingPolicy}</a></li>
            <li><a href="#" className="hover:text-white transition-colors">{t.footerReturns}</a></li>
            <li><a href="#" className="hover:text-white transition-colors">{t.footerContact}</a></li>
            <li><a href="#" className="hover:text-white transition-colors">{t.footerFAQ}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-300">
        {t.footerCopyright(year)}
      </div>
    </footer>
  );
}
