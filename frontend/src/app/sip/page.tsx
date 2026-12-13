import { Suspense } from "react";
import { Loading } from "@/components/ui";
import SipCalculator from "./SipCalculator";

export default function SipPage() {
  return (
    <Suspense fallback={<Loading />}>
      <SipCalculator />
    </Suspense>
  );
}
