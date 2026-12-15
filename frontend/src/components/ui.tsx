import type { ReactNode } from "react";
import { T, Tn } from "@/lib/i18n";

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-8">
      {eyebrow && <div className="eyebrow"><T>{eyebrow}</T></div>}
      <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl"><Tn node={title} /></h1>
      {children && <div className="mt-3 max-w-2xl text-muted"><Tn node={children} /></div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card p-5 ${className}`}>{children}</div>;
}

export function Stat({ label, value, hint, valueClass = "" }: { label: string; value: string; hint?: string; valueClass?: string }) {
  return (
    <div className="card p-4 sm:p-5" data-tilt>
      <div className="text-xs uppercase tracking-wider text-muted"><T>{label}</T></div>
      <div className={`mt-2 font-display text-2xl sm:text-3xl ${valueClass || "text-cream"}`}>{value}</div>
      {hint && <div className="mt-1.5 text-xs leading-snug text-muted"><T>{hint}</T></div>}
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

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-xl ${className}`} />;
}

/** Placeholder with the shape of a report page, so the layout does not jump when data arrives. */
export function StatSkeleton({ title }: { title: string }) {
  return (
    <div className="space-y-6" aria-busy="true">
      <div>
        <div className="eyebrow">Loading</div>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">Fetching the numbers… the first visit of the day can take a little longer.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />)}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function AiPending() {
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-gold-light to-gold-dark" />
      <div className="eyebrow">In plain English</div>
      <div className="mt-3 space-y-2"><Skeleton className="h-3 w-11/12" /><Skeleton className="h-3 w-4/5" /><Skeleton className="h-3 w-2/3" /></div>
      <p className="mt-3 text-xs text-muted">Writing a simple explanation of these numbers…</p>
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-700">{children}</p>;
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
