import { prefetch } from "@/lib/api";

/** API data each page needs on open. Loading it on hover makes the click feel instant. */
const PAGE_DATA: Record<string, string[]> = {
  "/markets": ["/markets/overview"],
  "/markets/indices": ["/markets/indices?group=all"],
  "/markets/sectors": ["/markets/indices?group=sectors"],
  "/markets/bonds": ["/markets/indices?group=bonds"],
  "/markets/etfs": ["/markets/etfs"],
  "/markets/currencies": ["/markets/currencies"],
  "/news": ["/news"],
  "/stocks": ["/stocks/quotes?symbols=RELIANCE%2CTCS%2CHDFCBANK"],
  "/mf": ["/mf/summary?codes=122639,120716,118989"],
  "/screener": ["/screener?sort=avg_turnover&asc=false&limit=100"],
  "/charts": ["/stocks/NIFTYBEES?explain=false"],
  "/compare": ["/stocks/compare?symbols=RELIANCE%2CTCS%2CHDFCBANK&years=1"],
  "/watchlists": ["/stocks/quotes?symbols=RELIANCE%2CHDFCBANK%2CTCS"],
};

export function warmFor(href: string) {
  const base = href.split("?")[0].split("#")[0];
  const paths = PAGE_DATA[base];
  if (paths) prefetch(paths);
}

/** After the first page settles, quietly load the data of the most-used pages. */
export function warmPopular() {
  prefetch(["/markets/overview", "/news", ...PAGE_DATA["/stocks"], ...PAGE_DATA["/mf"]]);
}
