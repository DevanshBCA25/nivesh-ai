import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { GUIDES } from "@/lib/learn";

export default function LearnPage() {
  return (
    <div>
      <PageHeader eyebrow="Personal Finance" title="Learn the basics">Short, plain-English guides to everyday money topics.</PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((g) => (
          <Link key={g.slug} href={`/learn/${g.slug}`} className="card p-6 transition hover:-translate-y-0.5 hover:border-gold/40">
            <h2 className="font-display text-xl text-cream">{g.title}</h2>
            <p className="mt-2 text-sm text-muted">{g.summary}</p>
            <span className="mt-3 inline-block text-sm text-gold-light">Read →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
