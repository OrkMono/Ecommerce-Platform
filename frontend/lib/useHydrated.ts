"use client";

import { useEffect, useState } from "react";

/**
 * useHydrated()
 * Returns true after client-side hydration completes.
 * Prevents hydration mismatches by deferring dynamic renders.
 */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return hydrated;
}
