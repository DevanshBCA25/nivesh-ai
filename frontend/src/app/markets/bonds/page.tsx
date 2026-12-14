import IndexTable from "@/components/IndexTable";
import { Card, PageHeader } from "@/components/ui";

export default function BondsPage() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Markets" title="Government bonds (G-Sec)">
        NSE&apos;s Government Securities indices track the value of Indian government bonds of different maturities.
      </PageHeader>
      <Card>
        <div className="text-xs uppercase tracking-wider text-muted">How to read this</div>
        <ul className="mt-3 space-y-1.5 text-sm text-cream/90">
          <li>• These are index levels (total-return style), not interest rates.</li>
          <li>• When interest rates (yields) fall, bond prices rise, so these indices go up. When yields rise, they fall.</li>
          <li>• Longer-maturity bonds (15 years and above) move more when rates change, so they carry more interest-rate risk.</li>
          <li>• The 1D Rate Index tracks overnight money, which barely moves. It works like a cash benchmark.</li>
        </ul>
      </Card>
      <IndexTable group="bonds" />
    </div>
  );
}
