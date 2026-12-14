import { Suspense } from "react";
import { Loading } from "@/components/ui";
import ChartsView from "./ChartsView";

export default function ChartsPage() {
  return <Suspense fallback={<Loading />}><ChartsView /></Suspense>;
}
