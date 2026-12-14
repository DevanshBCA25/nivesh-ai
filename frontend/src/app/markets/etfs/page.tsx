import { Suspense } from "react";
import { Loading } from "@/components/ui";
import EtfView from "./EtfView";

export default function EtfPage() {
  return <Suspense fallback={<Loading />}><EtfView /></Suspense>;
}
