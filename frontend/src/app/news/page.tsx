import NewsList from "@/components/NewsList";
import { PageHeader } from "@/components/ui";

export default function NewsPage() {
  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow="Market news" title="Indian market headlines">
        Recent English-language headlines about Indian markets, with a short AI summary. For company-specific news,
        open any stock report. Headlines link to the original publisher.
      </PageHeader>
      <NewsList limit={30} />
    </div>
  );
}
