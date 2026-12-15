"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { HI } from "@/lib/hi";

export type Lang = "en" | "hi";
const KEY = "nivesh.lang";
const listeners = new Set<() => void>();

function read(): Lang {
  try { return localStorage.getItem(KEY) === "hi" ? "hi" : "en"; } catch { return "en"; }
}

export function setLang(l: Lang) {
  localStorage.setItem(KEY, l);
  document.documentElement.lang = l === "hi" ? "hi" : "en";
  listeners.forEach((f) => f());
}

/** Current language. The server always renders English; the browser switches after loading. */
export function useLang(): Lang {
  return useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, read, () => "en");
}

export function tr(text: string, lang: Lang) {
  return lang === "hi" ? HI[text] ?? text : text;
}

/** Translates its text child (English is the key). Safe to use inside server components. */
export function T({ children, k }: { children?: string; k?: string }) {
  const lang = useLang();
  const key = k ?? children ?? "";
  return <>{lang === "hi" ? HI[key] ?? children ?? key : children ?? key}</>;
}

/** Translates a node only when it is plain text. */
export function Tn({ node }: { node: ReactNode }) {
  return typeof node === "string" ? <T>{node}</T> : <>{node}</>;
}

export function LangToggle() {
  const lang = useLang();
  return (
    <button type="button" onClick={() => setLang(lang === "hi" ? "en" : "hi")} aria-label="Change language"
      className="rounded-lg border border-line bg-white/70 px-2.5 py-1.5 text-xs font-semibold text-cream/85 hover:border-gold/50 hover:text-gold-light">
      {lang === "hi" ? "English" : "हिंदी"}
    </button>
  );
}
