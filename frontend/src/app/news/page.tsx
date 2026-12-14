import { Suspense } from "react";
import { Loading } from "@/components/ui";
import NewsView from "./NewsView";

export default function NewsPage() {
  return <Suspense fallback={<Loading />}><NewsView /></Suspense>;
}
