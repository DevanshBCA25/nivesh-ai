import IndexTable from "@/components/IndexTable";
import { PageHeader } from "@/components/ui";

export default function IndicesPage() {
  return (
    <div>
      <PageHeader eyebrow="Markets" title="All NSE indices">
        Every index published by NSE with its move over 1 day to 5 years. Click a column to sort.
      </PageHeader>
      <h2 className="mb-3 font-display text-xl text-cream">Broad market</h2>
      <IndexTable group="broad" />
      <h2 className="mb-3 mt-10 font-display text-xl text-cream">Every index</h2>
      <IndexTable group="all" search />
    </div>
  );
}
