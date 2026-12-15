import Link from "next/link";
import GuideArt from "@/components/GuideArt";
import LearnProgress from "@/components/LearnProgress";
import { T } from "@/lib/i18n";
import { PageHeader } from "@/components/ui";
import { GUIDES } from "@/lib/learn";

export default function LearnPage() {
  return (
    <div>
      <PageHeader eyebrow="Personal Finance" title="Learn the basics">
        Short, plain-English guides to everyday money topics, with charts and worked examples.
      </PageHeader>
      <LearnProgress slugs={GUIDES.map((g) => g.slug)} />
      <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {GUIDES.map((g) => (
          <Link key={g.slug} href={`/learn/${g.slug}`} className="card group overflow-hidden" data-tilt>
            <GuideArt slug={g.slug} className="aspect-[3/2] w-full" />
            <div className="p-5">
              <h2 className="font-display text-xl text-cream"><T>{g.title}</T></h2>
              <p className="mt-2 text-sm text-muted"><T>{g.summary}</T></p>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-gold-light"><T>Read →</T></span>{g.minutes && <span className="text-muted">{g.minutes} min</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
