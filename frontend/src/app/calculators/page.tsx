import { Suspense } from "react";
import { Loading } from "@/components/ui";
import Calculators from "./Calculators";

export default function CalculatorsPage() {
  return <Suspense fallback={<Loading />}><Calculators /></Suspense>;
}
