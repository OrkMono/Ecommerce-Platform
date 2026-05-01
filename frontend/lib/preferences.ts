export type LanguageCode = "en" | "km";
export type RegionCode = "KH" | "US" | "TH" | "VN" | "SG" | "MY" | "JP" | "KR" | "DE" | "FR";
export type CurrencyCode = "USD" | "KHR" | "THB" | "VND" | "SGD" | "MYR" | "JPY" | "KRW" | "EUR";

export interface CurrencyInfo {
  code: CurrencyCode;
  symbol: string;
  label: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  USD: { code: "USD", symbol: "$",    label: "US Dollar" },
  KHR: { code: "KHR", symbol: "៛",   label: "Cambodian Riel" },
  THB: { code: "THB", symbol: "฿",   label: "Thai Baht" },
  VND: { code: "VND", symbol: "₫",   label: "Vietnamese Dong" },
  SGD: { code: "SGD", symbol: "S$",  label: "Singapore Dollar" },
  MYR: { code: "MYR", symbol: "RM",  label: "Malaysian Ringgit" },
  JPY: { code: "JPY", symbol: "¥",   label: "Japanese Yen" },
  KRW: { code: "KRW", symbol: "₩",   label: "South Korean Won" },
  EUR: { code: "EUR", symbol: "€",   label: "Euro" },
};

/** Default USD + the local currency for a given region. */
export const REGION_CURRENCIES: Record<RegionCode, CurrencyCode> = {
  KH: "KHR",
  US: "USD",
  TH: "THB",
  VN: "VND",
  SG: "SGD",
  MY: "MYR",
  JP: "JPY",
  KR: "KRW",
  DE: "EUR",
  FR: "EUR",
};

/** Full country name for each region code (used to pre-fill checkout address). */
export const REGION_TO_COUNTRY: Record<RegionCode, string> = {
  KH: "Cambodia",
  US: "United States",
  TH: "Thailand",
  VN: "Vietnam",
  SG: "Singapore",
  MY: "Malaysia",
  JP: "Japan",
  KR: "South Korea",
  DE: "Germany",
  FR: "France",
};

/** Returns the country name for the currently stored region preference. */
export function getCountryFromRegion(): string {
  return REGION_TO_COUNTRY[getRegionPreference()];
}

const LANGUAGE_KEY = "shopwave_language";
const REGION_KEY   = "shopwave_region";
const CURRENCY_KEY = "shopwave_currency";
const REGION_AUTODETECT_ATTEMPTED_KEY = "shopwave_region_autodetect_attempted";
const REGION_EXPLICIT_KEY = "shopwave_region_explicit";

export const DEFAULT_LANGUAGE: LanguageCode = "en";
export const DEFAULT_REGION: RegionCode = "KH";

const VALID_REGIONS: RegionCode[] = ["KH", "US", "TH", "VN", "SG", "MY", "JP", "KR", "DE", "FR"];

function mapCountryToRegion(countryCode: string | null | undefined): RegionCode | null {
  if (!countryCode) return null;
  const upper = countryCode.toUpperCase();
  return VALID_REGIONS.includes(upper as RegionCode) ? (upper as RegionCode) : null;
}

function inferRegionFromLocale(): RegionCode | null {
  if (typeof window === "undefined") return null;
  const locales = navigator.languages?.length ? navigator.languages : [navigator.language];

  for (const locale of locales) {
    const parts = locale.split("-");
    if (parts.length > 1) {
      const mapped = mapCountryToRegion(parts[1]);
      if (mapped) return mapped;
    }
  }

  return null;
}

function inferRegionFromTimeZone(): RegionCode | null {
  if (typeof window === "undefined") return null;

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const map: Record<string, RegionCode> = {
    "Asia/Phnom_Penh": "KH",
    "Asia/Bangkok": "TH",
    "Asia/Ho_Chi_Minh": "VN",
    "Asia/Singapore": "SG",
    "Asia/Kuala_Lumpur": "MY",
    "Asia/Tokyo": "JP",
    "Asia/Seoul": "KR",
    "Europe/Berlin": "DE",
    "Europe/Paris": "FR",
    "America/New_York": "US",
    "America/Chicago": "US",
    "America/Denver": "US",
    "America/Los_Angeles": "US",
    "America/Anchorage": "US",
    "Pacific/Honolulu": "US",
  };

  return map[tz] || null;
}

async function inferRegionFromGeolocation(): Promise<RegionCode | null> {
  if (typeof window === "undefined" || !navigator.geolocation) return null;

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 4500,
        maximumAge: 10 * 60 * 1000,
      });
    });

    const lat = position.coords.latitude;
    const lon = position.coords.longitude;

    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`,
      { headers: { Accept: "application/json" } }
    );

    if (!res.ok) return null;

    const data = await res.json() as { address?: { country_code?: string } };
    return mapCountryToRegion(data.address?.country_code);
  } catch {
    return null;
  }
}

export function hasExplicitRegionPreference(): boolean {
  if (typeof window === "undefined") return false;
  const region = localStorage.getItem(REGION_KEY);
  return localStorage.getItem(REGION_EXPLICIT_KEY) === "1"
    && VALID_REGIONS.includes((region || "") as RegionCode);
}

function writeRegionPreference(region: RegionCode, explicit: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(REGION_KEY, region);
  localStorage.setItem(REGION_EXPLICIT_KEY, explicit ? "1" : "0");
  window.dispatchEvent(new Event("shopwave-preferences-changed"));
}

/**
 * First-visit region detection flow:
 * 1) Keep explicit user choice if already saved.
 * 2) Try geolocation-based country detection.
 * 3) Fallback to browser locale.
 * 4) Fallback to timezone mapping.
 * 5) Finally, default region.
 */
export async function ensureInitialRegionPreference(): Promise<RegionCode> {
  if (typeof window === "undefined") return DEFAULT_REGION;

  if (hasExplicitRegionPreference()) {
    return getRegionPreference();
  }

  const attempted = localStorage.getItem(REGION_AUTODETECT_ATTEMPTED_KEY) === "1";
  if (attempted) {
    return getRegionPreference();
  }

  localStorage.setItem(REGION_AUTODETECT_ATTEMPTED_KEY, "1");

  const geoDetected = await inferRegionFromGeolocation();
  if (geoDetected) {
    writeRegionPreference(geoDetected, false);
    return geoDetected;
  }

  const localeDetected = inferRegionFromLocale();
  if (localeDetected) {
    writeRegionPreference(localeDetected, false);
    return localeDetected;
  }

  const timezoneDetected = inferRegionFromTimeZone();
  if (timezoneDetected) {
    writeRegionPreference(timezoneDetected, false);
    return timezoneDetected;
  }

  return DEFAULT_REGION;
}

export function getLanguagePreference(): LanguageCode {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  const value = localStorage.getItem(LANGUAGE_KEY) as LanguageCode | null;
  return value || DEFAULT_LANGUAGE;
}

export function getRegionPreference(): RegionCode {
  if (typeof window === "undefined") return DEFAULT_REGION;
  const value = localStorage.getItem(REGION_KEY);
  return VALID_REGIONS.includes(value as RegionCode) ? (value as RegionCode) : DEFAULT_REGION;
}

export function setLanguagePreference(language: LanguageCode) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LANGUAGE_KEY, language);
  window.dispatchEvent(new Event("shopwave-preferences-changed"));
}

export function setRegionPreference(region: RegionCode) {
  writeRegionPreference(region, true);
}

export function getCurrencyPreference(): CurrencyCode {
  if (typeof window === "undefined") return "USD";
  const value = localStorage.getItem(CURRENCY_KEY) as CurrencyCode | null;
  const valid = Object.keys(CURRENCIES) as CurrencyCode[];
  return valid.includes(value as CurrencyCode) ? (value as CurrencyCode) : "USD";
}

export function setCurrencyPreference(currency: CurrencyCode) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CURRENCY_KEY, currency);
  window.dispatchEvent(new Event("shopwave-preferences-changed"));
}
