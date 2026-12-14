"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import NewsList from "@/components/NewsList";
import { PageHeader } from "@/components/ui";

const SECTIONS: [string, string][] = [
  ["market", "Markets"], ["economy", "Economy & Policy"], ["companies", "Companies"], ["tech", "Tech"],
  ["money", "Personal Finance"], ["funds", "Mutual Funds"], ["ipo", "IPOs"],
];

export default function NewsView() {
  const c = useSearchParams().get("c") ?? "market";
  const active = SECTIONS.find(([k]) => k === c)?.[0] ?? "market";
  const label = SECTIONS.find(([k]) => k === active)![1];
  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow="News" title={`${label} news`}>
        Latest headlines from Indian business publishers, with a short AI summary. Every headline links to the original article.
      </PageHeader>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {SECTIONS.map(([k, l]) => (
          <Link key={k} href={k === "market" ? "/news" : `/news?c=${k}`} className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm ${active === k ? "btn-gold" : "btn-ghost"}`}>{l}</Link>
        ))}
      </div>
      <NewsList key={active} category={active === "market" ? undefined : active} limit={40} />
    </div>
  );
}
