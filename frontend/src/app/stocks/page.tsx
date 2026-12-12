"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import StockSearch from "@/components/StockSearch";

export default function StocksPage() {
  const router = useRouter();
  return (
    <div>
      <h1 className="text-2xl font-bold">Stock health report</h1>
      <p className="mt-1 text-slate-600">NSE stock ka symbol ya naam likho, jaise &quot;RELIANCE&quot; ya &quot;infosys&quot;.</p>
      <div className="mt-4"><StockSearch onPick={(h) => router.push(`/stocks/${encodeURIComponent(h.symbol)}`)} /></div>
      <p className="mt-6 text-sm text-slate-600">
        Do ya zyada stocks saath mein dekhne hain? <Link href="/compare" className="text-emerald-700 underline">Compare karo</Link>
      </p>
    </div>
  );
}
