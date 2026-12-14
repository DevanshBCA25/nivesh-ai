import IndexTable from "@/components/IndexTable";
import { PageHeader } from "@/components/ui";

export default function SectorsPage() {
  return (
    <div>
      <PageHeader eyebrow="Markets" title="Sectors">
        How each sector index has moved. Sorted by today&apos;s change; click a column to sort by another period.
      </PageHeader>
      <IndexTable group="sectors" />
    </div>
  );
}
