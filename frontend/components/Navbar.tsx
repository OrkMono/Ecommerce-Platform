"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Search,
  LogOut,
  LayoutDashboard,
  MapPin,
  Menu,
  ChevronRight,
  X,
} from "lucide-react";
import { productsApi, cartApi, CART_CHANGED_EVENT } from "@/lib/api";
import { getUser, clearAuth, isLoggedIn } from "@/lib/auth";
import {
  DEFAULT_REGION,
  ensureInitialRegionPreference,
  getLanguagePreference,
  getRegionPreference,
  hasExplicitRegionPreference,
  setRegionPreference,
  type LanguageCode,
  type RegionCode,
} from "@/lib/preferences";
import { BRANDING_CHANGED_EVENT, DEFAULT_LOGO_URL, getLogoUrl } from "@/lib/branding";
import { useTranslation } from "@/lib/useTranslation";
import type { User as UserType, Category } from "@/types";

const REGION_OPTIONS: Array<{ code: RegionCode; label: string }> = [
  { code: "KH", label: "Cambodia" },
  { code: "US", label: "United States" },
  { code: "TH", label: "Thailand" },
  { code: "VN", label: "Vietnam" },
  { code: "SG", label: "Singapore" },
  { code: "MY", label: "Malaysia" },
  { code: "JP", label: "Japan" },
  { code: "KR", label: "South Korea" },
  { code: "DE", label: "Germany" },
  { code: "FR", label: "France" },
];

function NavbarContent() {
  const t = useTranslation();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchDepartment, setSearchDepartment] = useState<string>("all");
  const [searchSuggestions, setSearchSuggestions] = useState<Array<{ id: number; name: string }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [departmentsOpen, setDepartmentsOpen] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const [zipCode, setZipCode] = useState("");
  const [locationStatus, setLocationStatus] = useState("");
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cartCount, setCartCount] = useState(0);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [region, setRegion] = useState<RegionCode>(DEFAULT_REGION);
  const [selectedRegion, setSelectedRegion] = useState<RegionCode>(DEFAULT_REGION);
  const [regionReady, setRegionReady] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string>(DEFAULT_LOGO_URL);

  useEffect(() => {
    const syncAuthState = () => {
      const loggedIn = isLoggedIn();
      const user = loggedIn ? getUser() : null;
      setCurrentUser(user);

      if (loggedIn) {
        cartApi
          .get()
          .then((cart) => setCartCount((cart as { item_count?: number }).item_count || 0))
          .catch(() => setCartCount(0));
      } else {
        setCartCount(0);
      }
    };

    const syncPreferences = () => {
      setLanguage(getLanguagePreference());
      const currentRegion = getRegionPreference();
      setRegion(currentRegion);
      setSelectedRegion(currentRegion);
    };

    const syncBranding = () => {
      setLogoUrl(getLogoUrl());
    };

    syncAuthState();
    syncBranding();

    if (hasExplicitRegionPreference()) {
      syncPreferences();
      setRegionReady(true);
    } else {
      ensureInitialRegionPreference().finally(() => {
        syncPreferences();
        setRegionReady(true);
      });
    }

    productsApi
      .getCategories()
      .then((data) => setCategories(data as Category[]))
      .catch(() => setCategories([]));

    window.addEventListener("shopwave-auth-changed", syncAuthState);
    window.addEventListener("shopwave-preferences-changed", syncPreferences);
    window.addEventListener(CART_CHANGED_EVENT, syncAuthState);
    window.addEventListener(BRANDING_CHANGED_EVENT, syncBranding);
    return () => {
      window.removeEventListener("shopwave-auth-changed", syncAuthState);
      window.removeEventListener("shopwave-preferences-changed", syncPreferences);
      window.removeEventListener(CART_CHANGED_EVENT, syncAuthState);
      window.removeEventListener(BRANDING_CHANGED_EVENT, syncBranding);
    };
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchSuggestions([]);
      return;
    }

    const timer = setTimeout(() => {
      productsApi
        .getAll({
          search: searchQuery.trim(),
          category_id: searchDepartment !== "all" ? Number(searchDepartment) : undefined,
          limit: 6,
        })
        .then((items) => {
          const suggestions = (items as Array<{ id: number; name: string }>).map((item) => ({
            id: item.id,
            name: item.name,
          }));
          setSearchSuggestions(suggestions);
          setActiveIndex(-1);
          setShowSuggestions(true);
        })
        .catch(() => {
          setSearchSuggestions([]);
        });
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery, searchDepartment]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = searchQuery.trim();
    const params = new URLSearchParams();
    if (term) {
      params.set("search", term);
    }
    if (searchDepartment !== "all") {
      params.set("category_id", searchDepartment);
    }
    router.push(`/products${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleLogout = () => {
    clearAuth();
    setCurrentUser(null);
    setCartCount(0);
    router.push("/");
  };

  const handleSelectSuggestion = (id: number) => {
    setShowSuggestions(false);
    setSearchSuggestions([]);
    setActiveIndex(-1);
    setSearchQuery("");
    router.push(`/products/${id}`);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || searchSuggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, searchSuggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelectSuggestion(searchSuggestions[activeIndex].id);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setActiveIndex(-1);
    }
  };

  const openDepartments = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setDepartmentsOpen(true);
  };

  const closeDepartments = () => {
    closeTimerRef.current = setTimeout(() => setDepartmentsOpen(false), 150);
  };

  const getRegionLabel = (code: RegionCode) => {
    return REGION_OPTIONS.find((option) => option.code === code)?.label || code;
  };

  const applyZipCode = () => {
    if (zipCode.trim().length === 0) {
      setLocationStatus("Enter a zip code first.");
      return;
    }

    setRegionPreference(selectedRegion);
    setLocationStatus(`Location updated to ${getRegionLabel(selectedRegion)}.`);
  };

  const handleDoneLocation = () => {
    setRegionPreference(selectedRegion);
    setRegionOpen(false);
    setLocationStatus("");
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/70 bg-gradient-to-r from-shopwave-navy to-slate-900 text-white shadow-lg">
      <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-3 py-2">
        <Link href="/" className="rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60">
          <div className="flex items-center gap-2">
            <div className="relative h-9 w-9 overflow-hidden rounded-md bg-white/10">
              <Image
                src={logoUrl}
                alt="KHshop logo"
                fill
                sizes="36px"
                className="object-cover"
              />
            </div>
            <div>
              <div className="font-[var(--font-heading)] text-xl font-bold leading-none tracking-tight">KHshop</div>
              <div className="leading-none text-[11px] text-cyan-200">marketplace</div>
            </div>
          </div>
        </Link>

        <div className="relative hidden lg:block">
          <button
            type="button"
            onClick={() => {
              setSelectedRegion(region);
              setZipCode("");
              setLocationStatus("");
              setRegionOpen(true);
            }}
            className="flex items-center gap-1 rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60"
          >
            <MapPin size={17} className="mt-1" />
            <div className="text-left leading-tight">
              <p className="text-[10px] uppercase tracking-wide text-slate-300">{t.deliverTo}</p>
              <p className="text-sm font-bold text-white">{regionReady ? getRegionLabel(region) : "Detecting..."}</p>
            </div>
          </button>
        </div>

        <form onSubmit={handleSearch} className="relative flex min-w-0 flex-1 overflow-visible rounded-lg border border-slate-300/30 bg-white shadow-sm">
          <label htmlFor="department" className="sr-only">Department</label>
          <select
            id="department"
            value={searchDepartment}
            onChange={(e) => setSearchDepartment(e.target.value)}
            className="max-w-[130px] rounded-l-lg border-r border-slate-200 bg-slate-100 px-2 text-xs font-semibold text-slate-700 outline-none"
          >
            <option value="all">{t.allDepartments}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>{cat.name}</option>
            ))}
          </select>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => {
              setTimeout(() => { setShowSuggestions(false); setActiveIndex(-1); }, 140);
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder={t.search}
            className="flex-1 px-3 py-2 text-slate-900 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-r-lg bg-shopwave-sky px-4 py-2 text-white transition-colors hover:bg-shopwave-skyDeep"
            aria-label="Search"
          >
            <Search size={18} />
          </button>

          {showSuggestions && searchSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-[70] overflow-hidden rounded-b-lg border border-slate-200 border-t-0 bg-white shadow-xl">
              {searchSuggestions.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={() => handleSelectSuggestion(item.id)}
                  className={`flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-sm text-slate-700 transition-colors last:border-b-0 ${idx === activeIndex ? "bg-shopwave-sky/10 text-shopwave-skyDeep" : "hover:bg-slate-50"}`}
                  aria-selected={idx === activeIndex}
                >
                  <span className="line-clamp-1">{item.name}</span>
                  <ChevronRight size={14} className="shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          )}
        </form>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/settings/language"
            className="leading-tight rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60"
          >
            <p className="text-[10px] uppercase tracking-wide text-slate-300">Language</p>
            <p className="text-sm font-semibold">{language === "km" ? "Khmer" : "English"}</p>
          </Link>

          {currentUser ? (
            <Link href="/orders" className="leading-tight rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60">
              <p className="text-[11px] text-slate-300">{t.accountHello}, {currentUser.full_name.split(" ")[0]}</p>
              <p className="text-sm font-semibold">{t.accountLabel}</p>
            </Link>
          ) : (
            <Link href="/auth/login" className="leading-tight rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60">
              <p className="text-[11px] text-slate-300">{t.accountHello}, {t.signIn}</p>
              <p className="text-sm font-semibold">{t.accountLabel}</p>
            </Link>
          )}

          <Link href="/orders" className="leading-tight rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60">
            <p className="text-[11px] text-slate-300">{t.returns}</p>
            <p className="text-sm font-semibold">& {t.orders}</p>
          </Link>

          <Link href="/cart" className="flex items-end gap-1 rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60">
            <span className="rounded-full bg-teal-300 px-1.5 text-xs font-bold text-slate-900">{cartCount}</span>
            <ShoppingCart size={22} />
            <span className="text-sm font-semibold">{t.cart}</span>
          </Link>

          {currentUser?.is_admin && (
            <Link href="/admin" className="rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60">
              <LayoutDashboard size={18} />
            </Link>
          )}

          {currentUser && (
            <button onClick={handleLogout} className="rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60" aria-label="Logout">
              <LogOut size={18} />
            </button>
          )}
        </div>

        <button className="rounded-md border border-transparent p-1.5 text-white/90 transition-colors hover:border-white/50 lg:hidden" aria-label="menu">
          <Menu size={20} />
        </button>

        <Link href="/cart" className="flex items-center gap-1 rounded-md border border-transparent px-2 py-1 transition-colors hover:border-white/60 lg:hidden">
          <span className="rounded-full bg-teal-300 px-1.5 text-xs font-bold text-slate-900">{cartCount}</span>
          <ShoppingCart size={20} />
        </Link>
      </div>

      {regionOpen && (
        <>
          <button
            type="button"
            aria-label="Close location dialog backdrop"
            onClick={() => setRegionOpen(false)}
            className="fixed inset-0 z-[75] bg-black/35"
          />
          <div className="fixed left-1/2 top-16 z-[80] w-[360px] -translate-x-1/2 overflow-hidden rounded-md bg-white text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-3">
              <p className="text-2 font-semibold text-base">Choose your location</p>
              <button
                type="button"
                aria-label="Close location dialog"
                onClick={() => setRegionOpen(false)}
                className="rounded p-1 text-slate-700 hover:bg-slate-200"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 px-4 py-5">
              <p className="text-sm text-slate-600">
                Delivery options and delivery speeds may vary for different locations
              </p>

              <Link
                href={currentUser ? "/orders" : "/auth/login"}
                onClick={() => setRegionOpen(false)}
                className="block w-full rounded-full bg-[#ffd814] px-4 py-2 text-center text-base font-medium text-slate-900 transition-colors hover:bg-[#f7ca00]"
              >
                {currentUser ? "Use your saved addresses" : "Sign in to see your addresses"}
              </Link>

              <div className="flex items-center gap-3 text-sm text-slate-500">
                <div className="h-px flex-1 bg-slate-300" />
                <span>or enter a zip code</span>
                <div className="h-px flex-1 bg-slate-300" />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  placeholder="Zip code"
                  className="h-10 flex-1 rounded-lg border border-slate-400 px-3 text-sm outline-none focus:border-shopwave-sky"
                />
                <button
                  type="button"
                  onClick={applyZipCode}
                  className="h-10 min-w-[104px] rounded-full border border-slate-400 px-4 text-base font-medium text-slate-800 transition-colors hover:bg-slate-100"
                >
                  Apply
                </button>
              </div>

              {locationStatus && (
                <p className="text-xs font-medium text-slate-600">{locationStatus}</p>
              )}

              <div className="flex items-center gap-3 text-sm text-slate-500">
                <div className="h-px flex-1 bg-slate-300" />
                <span>or ship outside the US</span>
                <div className="h-px flex-1 bg-slate-300" />
              </div>

              <select
                value={selectedRegion}
                onChange={(e) => {
                  const newRegion = e.target.value as RegionCode;
                  setSelectedRegion(newRegion);
                  setLocationStatus("");
                }}
                className="h-10 w-full rounded-lg border border-slate-400 px-3 text-base outline-none focus:border-shopwave-sky"
              >
                {REGION_OPTIONS.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))}
              </select>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleDoneLocation}
                  className="rounded-full bg-[#ffd814] px-4 py-2 text-base font-medium text-slate-900 transition-colors hover:bg-[#f7ca00]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="border-t border-white/10 bg-slate-900/60 px-3 py-2">
        <div className="mx-auto flex max-w-[1600px] items-center gap-5 overflow-x-auto text-sm">
          <button
            type="button"
            onMouseEnter={openDepartments}
            onMouseLeave={closeDepartments}
            className="flex items-center gap-1 whitespace-nowrap font-semibold hover:underline"
          >
            <Menu size={15} /> {t.allDepartments}
          </button>
          <Link href="/products?sort_by=total_reviews&sort_order=desc" className="whitespace-nowrap hover:underline">
            {t.bestSellers}
          </Link>
          <Link href="/products?sort_by=created_at&sort_order=desc" className="whitespace-nowrap hover:underline">
            {t.newArrivals}
          </Link>
        </div>
      </div>

      {departmentsOpen && (
        <div
          className="absolute left-0 right-0 top-full z-[70] border-t border-slate-700 bg-white text-slate-800 shadow-2xl"
          onMouseEnter={openDepartments}
          onMouseLeave={closeDepartments}
        >
          <div className="mx-auto grid max-w-[1600px] grid-cols-4 gap-0 px-6 py-6">
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{t.categories}</p>
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/products"
                    onClick={() => setDepartmentsOpen(false)}
                    className="block rounded px-2 py-1.5 text-sm font-semibold text-shopwave-sky hover:bg-slate-100"
                  >
                    {t.allProducts}
                  </Link>
                </li>
                {categories.slice(0, Math.ceil(categories.length / 2)).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/products?category_id=${cat.id}`}
                      onClick={() => setDepartmentsOpen(false)}
                      className="flex items-center gap-1.5 rounded px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
                    >
                      <ChevronRight size={13} className="text-slate-400" />
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">{t.categories}</p>
              <ul className="space-y-1">
                {categories.slice(Math.ceil(categories.length / 2)).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/products?category_id=${cat.id}`}
                      onClick={() => setDepartmentsOpen(false)}
                      className="flex items-center gap-1.5 rounded px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
                    >
                      <ChevronRight size={13} className="text-slate-400" />
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">Help & Settings</p>
              <ul className="space-y-1 text-sm text-slate-700">
                <li className="rounded px-2 py-1.5 hover:bg-slate-100">Account</li>
                <li className="rounded px-2 py-1.5 hover:bg-slate-100">Orders</li>
                <li className="rounded px-2 py-1.5 hover:bg-slate-100">Returns</li>
              </ul>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">Resources</p>
              <ul className="space-y-1 text-sm text-slate-700">
                <li className="rounded px-2 py-1.5 hover:bg-slate-100">FAQ</li>
                <li className="rounded px-2 py-1.5 hover:bg-slate-100">Contact Us</li>
                <li className="rounded px-2 py-1.5 hover:bg-slate-100">Support</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

export default NavbarContent;
