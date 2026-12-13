import { Suspense } from "react";
import { Loading } from "@/components/ui";
import StockView from "./StockView";

export default function StockPage() {
  return (
    <Suspense fallback={<Loading text="Building report…" />}>
      <StockView />
    </Suspense>
  );
}
