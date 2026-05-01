"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getCurrencyPreference,
  CURRENCIES,
  type CurrencyCode,
} from "@/lib/preferences";

// Approximate exchange rates relative to USD
const EXCHANGE_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  KHR: 4100,
  THB: 36,
  VND: 25400,
  SGD: 1.35,
  MYR: 4.7,
  JPY: 155,
  KRW: 1385,
  EUR: 0.93,
};

export function useCurrency() {
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setCurrency(getCurrencyPreference());

    const onPrefChange = () => setCurrency(getCurrencyPreference());
    window.addEventListener("shopwave-preferences-changed", onPrefChange);
    return () => window.removeEventListener("shopwave-preferences-changed", onPrefChange);
  }, []);

  const format = useCallback(
    (usdAmount: number): string => {
      const info = CURRENCIES[currency];
      const rate = EXCHANGE_RATES[currency] ?? 1;
      const converted = usdAmount * rate;

      // Currencies that don't use decimals
      const noDecimal: CurrencyCode[] = ["KHR", "VND", "JPY", "KRW"];
      const formatted = noDecimal.includes(currency)
        ? Math.round(converted).toLocaleString()
        : converted.toFixed(2);

      return `${info.symbol}${formatted}`;
    },
    [currency],
  );

  return { currency, format, info: CURRENCIES[currency] };
}
