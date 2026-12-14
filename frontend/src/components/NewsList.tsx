"use client";

import { useEffect, useState } from "react";
import { api, type NewsResult } from "@/lib/api";
import { AiBox, Loading } from "./ui";

function ago(iso: string | null, now: number) {
  if (!iso) return "";
  const mins = Math.round((now - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  const h = Math.round(mins / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

export default function NewsList({ symbol, category, limit = 12 }: { symbol?: string; category?: string; limit?: number }) {
  const [data, setData] = useState<NewsResult | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const qs = symbol ? `?symbol=${encodeURIComponent(symbol)}` : category ? `?category=${encodeURIComponent(category)}` : "";
    api<NewsResult>(`/news${qs}`)
      .then((d) => { setData(d); setNow(Date.now()); })
      .catch(() => setFailed(true));
  }, [symbol, category]);

  if (failed) return <p className="text-sm text-muted">News is not available right now.</p>;
  if (!data) return <Loading text="Loading headlines…" />;
  if (!data.items.length) return <p className="text-sm text-muted">No recent headlines yet. News is collected once a day after market close.</p>;

  return (
    <div className="space-y-4">
      {data.summary?.text && <AiBox title="AI summary of these headlines" text={data.summary.text} />}
      <ul className="card divide-y divide-line">
        {data.items.slice(0, limit).map((n) => (
          <li key={n.url}>
            <a href={n.url} target="_blank" rel="noopener noreferrer nofollow" className="group flex gap-4 p-4 hover:bg-white/[0.02]">
              <div className="min-w-0 flex-1">
                <div className="text-sm leading-snug text-cream group-hover:text-gold-light">{n.title}</div>
                <div className="mt-1 text-xs text-muted">{n.source}{n.published_at ? ` · ${ago(n.published_at, now)}` : ""}</div>
              </div>
              <span className="self-center text-muted group-hover:text-gold-light">↗</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">{data.attribution}</p>
    </div>
  );
}
