import { Suspense } from "react";
import FundView from "./FundView";

export default function FundPage() {
  return (
    <Suspense fallback={<p>Analysis ho raha hai...</p>}>
      <FundView />
    </Suspense>
  );
}
