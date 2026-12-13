import { Suspense } from "react";
import { Loading } from "@/components/ui";
import FundView from "./FundView";

export default function FundPage() {
  return (
    <Suspense fallback={<Loading text="Analyzing fund…" />}>
      <FundView />
    </Suspense>
  );
}
