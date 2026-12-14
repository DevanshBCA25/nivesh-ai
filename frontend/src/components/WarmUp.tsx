"use client";

import { useEffect } from "react";
import { warmPopular } from "@/lib/prefetch";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Wakes the free-tier API as soon as anyone opens the site, then preloads the most-used data
 *  in the background so moving between pages does not wait on the server. */
export default function WarmUp() {
  useEffect(() => {
    fetch(`${BASE}/health`, { cache: "no-store" }).catch(() => {});
    const t = setTimeout(warmPopular, 1500);
    return () => clearTimeout(t);
  }, []);
  return null;
}
