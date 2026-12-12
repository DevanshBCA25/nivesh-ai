import { Suspense } from "react";
import SipCalculator from "./SipCalculator";

export default function SipPage() {
  return (
    <Suspense fallback={<p>Load ho raha hai...</p>}>
      <SipCalculator />
    </Suspense>
  );
}
