import { Suspense } from "react";
import { Loading } from "@/components/ui";
import CompareView from "./CompareView";

export default function ComparePage() {
  return (
    <Suspense fallback={<Loading />}>
      <CompareView />
    </Suspense>
  );
}
