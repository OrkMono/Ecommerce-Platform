// lib/banners.ts — Hero banner slides stored in localStorage, managed via Admin panel.

const BANNERS_KEY = "shopwave_banners";
export const BANNERS_CHANGED_EVENT = "shopwave-banners-changed";

export interface BannerSlide {
  id: string;
  title: string;
  subtitle: string;
  cta: string;        // button label
  link: string;       // button href
  bg: string;         // CSS gradient string, e.g. "linear-gradient(...)"
  image_url?: string; // optional background image URL
}

// Real CSS gradient values (not Tailwind classes — those get purged at build time)
export const BG_OPTIONS: { label: string; value: string }[] = [
  { label: "Blue Ocean",  value: "linear-gradient(to right, #1d9bf0, #06b6d4, #1f2a44)" },
  { label: "Teal",        value: "linear-gradient(to right, #14b8a6, #06b6d4, #1d4ed8)" },
  { label: "Indigo",      value: "linear-gradient(to right, #6366f1, #0ea5e9, #14b8a6)" },
  { label: "Rose",        value: "linear-gradient(to right, #f43f5e, #ec4899, #9333ea)" },
  { label: "Amber Fire",  value: "linear-gradient(to right, #f59e0b, #fb923c, #ef4444)" },
  { label: "Forest",      value: "linear-gradient(to right, #16a34a, #10b981, #0d9488)" },
  { label: "Sunset",      value: "linear-gradient(to right, #7c3aed, #db2777, #f97316)" },
  { label: "Midnight",    value: "linear-gradient(to right, #0f172a, #1e3a5f, #0ea5e9)" },
];

export const DEFAULT_BANNERS: BannerSlide[] = [
  {
    id: "default-1",
    title: "Today's Deals — Up to 70% Off",
    subtitle: "See all offers",
    cta: "Shop Deals",
    link: "/products",
    bg: BG_OPTIONS[0].value,
    image_url: "",
  },
  {
    id: "default-2",
    title: "New Arrivals This Week",
    subtitle: "Check out what's new",
    cta: "Shop New",
    link: "/products?sort_by=created_at&sort_order=desc",
    bg: BG_OPTIONS[1].value,
    image_url: "",
  },
  {
    id: "default-3",
    title: "Free Shipping on Orders $35+",
    subtitle: "Conditions apply",
    cta: "Shop Now",
    link: "/products",
    bg: BG_OPTIONS[2].value,
    image_url: "",
  },
];

export function getBanners(): BannerSlide[] {
  if (typeof window === "undefined") return DEFAULT_BANNERS;
  try {
    const raw = localStorage.getItem(BANNERS_KEY);
    if (!raw) return DEFAULT_BANNERS;
    const parsed = JSON.parse(raw) as BannerSlide[];
    return parsed.length > 0 ? parsed : DEFAULT_BANNERS;
  } catch {
    return DEFAULT_BANNERS;
  }
}

export function saveBanners(banners: BannerSlide[]): void {
  localStorage.setItem(BANNERS_KEY, JSON.stringify(banners));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(BANNERS_CHANGED_EVENT));
  }
}
