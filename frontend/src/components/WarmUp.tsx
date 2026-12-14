"use client";

import { useEffect } from "react";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Wakes the free-tier API as soon as anyone opens the site, so the first real request is faster. */
export default function WarmUp() {
  useEffect(() => {
    fetch(`${BASE}/health`, { cache: "no-store" }).catch(() => {});
  }, []);
  return null;
}
