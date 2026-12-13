import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-8">
      {eyebrow && <div className="eyebrow">{eyebrow}</div>}
      <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">{title}</h1>
      {children && <div className="mt-3 max-w-2xl text-muted">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card p-5 ${className}`}>{children}</div>;
}

export function Stat({ label, value, hint, valueClass = "" }: { label: string; value: string; hint?: string; valueClass?: string }) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
      <div className={`mt-2 font-display text-2xl sm:text-3xl ${valueClass || "text-cream"}`}>{value}</div>
      {hint && <div className="mt-1.5 text-xs leading-snug text-muted">{hint}</div>}
    </div>
  );
}

export function Loading({ text = "Loading…" }: { text?: string }) {
  return (
    <div className="flex items-center gap-3 text-muted">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
      {text}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-rose-400/30 bg-rose-400/5 p-3 text-sm text-rose-300">{children}</p>;
}

export function AiBox({ text, title = "In plain English" }: { text: string; title?: string }) {
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-gold-light to-gold-dark" />
      <div className="eyebrow">{title}</div>
      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-cream/90">{text}</p>
    </div>
  );
}
