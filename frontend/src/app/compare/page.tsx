import { Suspense } from "react";
import CompareView from "./CompareView";

export default function ComparePage() {
  return (
    <Suspense fallback={<p>Load ho raha hai...</p>}>
      <CompareView />
    </Suspense>
  );
}
