"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  getLanguagePreference,
  getRegionPreference,
  getCurrencyPreference,
  setLanguagePreference,
  setCurrencyPreference,
  CURRENCIES,
  REGION_CURRENCIES,
  type LanguageCode,
  type CurrencyCode,
} from "@/lib/preferences";

const LANGUAGE_OPTIONS: Array<{
  code: LanguageCode;
  nativeName: string;
  label: string;
}> = [
  { code: "en", nativeName: "English",  label: "EN" },
  { code: "km", nativeName: "ខ្មែរ",    label: "KM" },
];

export default function LanguageSettingsPage() {
  const router = useRouter();

  const [selectedLang, setSelectedLang]       = useState<LanguageCode>("en");
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>("USD");
  const [localCurrency, setLocalCurrency]     = useState<CurrencyCode>("USD");
  const [saved, setSaved]                     = useState(false);

  useEffect(() => {
    const lang     = getLanguagePreference();
    const region   = getRegionPreference();
    const currency = getCurrencyPreference();
    const local    = REGION_CURRENCIES[region];

    setSelectedLang(lang);
    setSelectedCurrency(currency);
    setLocalCurrency(local);
  }, []);

  const handleSave = () => {
    setLanguagePreference(selectedLang);
    setCurrencyPreference(selectedCurrency);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      router.back();
    }, 900);
  };

  const localInfo = CURRENCIES[localCurrency];
  const usdInfo   = CURRENCIES["USD"];

  return (
    <div className="min-h-screen bg-[#f3f4f6] py-8 px-4">
      <div className="mx-auto max-w-xl overflow-hidden rounded-lg bg-white shadow-sm">

        {/* Language Settings */}
        <div className="border-b border-slate-200 px-6 py-6">
          <h2 className="mb-1 text-lg font-bold text-slate-900">Language Settings</h2>
          <p className="mb-5 text-sm text-slate-500">
            Select the language you prefer for browsing, shopping, and communications.
          </p>

          <div className="space-y-1">
            {LANGUAGE_OPTIONS.map((lang) => (
              <label
                key={lang.code}
                className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5 hover:bg-slate-50"
              >
                <input
                  type="radio"
                  name="language"
                  value={lang.code}
                  checked={selectedLang === lang.code}
                  onChange={() => setSelectedLang(lang.code)}
                  className="h-4 w-4 accent-[#007185]"
                />
                <span className="text-sm text-slate-800">
                  {lang.nativeName}{" "}
                  <span className="text-slate-500">- {lang.label}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Currency Settings */}
        <div className="border-b border-slate-200 px-6 py-6">
          <h2 className="mb-1 text-lg font-bold text-slate-900">Currency Settings</h2>
          <p className="mb-5 text-sm text-slate-500">
            Select the currency you want to shop with.
          </p>

          <div className="space-y-1 mb-4">
            {/* Always-present USD option */}
            <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5 hover:bg-slate-50">
              <input
                type="radio"
                name="currency"
                value="USD"
                checked={selectedCurrency === "USD"}
                onChange={() => setSelectedCurrency("USD")}
                className="h-4 w-4 accent-[#007185]"
              />
              <span className="text-sm text-slate-800">
                {usdInfo.symbol} - {usdInfo.code} - {usdInfo.label}{" "}
                <span className="text-slate-500">(Default)</span>
              </span>
            </label>

            {/* Local currency for the selected region — only show if it differs from USD */}
            {localCurrency !== "USD" && (
              <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5 hover:bg-slate-50">
                <input
                  type="radio"
                  name="currency"
                  value={localCurrency}
                  checked={selectedCurrency === localCurrency}
                  onChange={() => setSelectedCurrency(localCurrency)}
                  className="h-4 w-4 accent-[#007185]"
                />
                <span className="text-sm text-slate-800">
                  {localInfo.code} - {localInfo.label}
                </span>
              </label>
            )}
          </div>

          {/* Dropdown mirrors the radio selection */}
          <select
            value={selectedCurrency}
            onChange={(e) => setSelectedCurrency(e.target.value as CurrencyCode)}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none focus:border-[#007185] focus:ring-1 focus:ring-[#007185]"
          >
            <option value="USD">
              {usdInfo.symbol} - {usdInfo.code} - {usdInfo.label} (Default)
            </option>
            {localCurrency !== "USD" && (
              <option value={localCurrency}>
                {localInfo.symbol} - {localInfo.code} - {localInfo.label}
              </option>
            )}
          </select>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between px-6 py-5">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-full border border-slate-400 bg-white px-5 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saved}
            className="rounded-full bg-[#ffd814] px-5 py-1.5 text-sm font-medium text-slate-900 transition-colors hover:bg-[#f7ca00] disabled:opacity-70"
          >
            {saved ? "Saved!" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
