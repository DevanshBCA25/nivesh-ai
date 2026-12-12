import { Suspense } from "react";
import StockView from "./StockView";

export default function StockPage() {
  return (
    <Suspense fallback={<p>Report ban raha hai...</p>}>
      <StockView />
    </Suspense>
  );
}
