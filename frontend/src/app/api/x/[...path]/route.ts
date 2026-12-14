// Same-origin proxy for read-only API calls. Vercel's CDN keeps each answer for 30 minutes and can
// serve a slightly older copy while it refreshes in the background, so most visitors never wait for
// the free-tier API server (which sleeps when idle).
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const ALLOWED = ["markets", "stocks", "mf", "news", "screener", "quiz"];

export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  if (!path.length || !ALLOWED.includes(path[0]) || path.some((p) => p === ".." || p.includes("/"))) {
    return Response.json({ detail: "Not found" }, { status: 404 });
  }
  const search = new URL(req.url).search;
  const fwd = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "";
  let upstream: Response;
  try {
    upstream = await fetch(`${BASE}/${path.map(encodeURIComponent).join("/")}${search}`, {
      headers: { accept: "application/json", ...(fwd ? { "x-forwarded-for": fwd.split(",")[0].trim() } : {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(90_000),
    });
  } catch {
    return Response.json({ detail: "The data server is waking up. Please try again in a few seconds." }, { status: 503, headers: { "cache-control": "no-store" } });
  }
  const body = await upstream.text();
  const ok = upstream.status === 200;
  const isSearch = path[path.length - 1] === "search";
  const cache = ok
    ? `public, max-age=60, s-maxage=${isSearch ? 86400 : 1800}, stale-while-revalidate=86400`
    : "no-store";
  return new Response(body, {
    status: upstream.status,
    headers: { "content-type": "application/json", "cache-control": cache, "cdn-cache-control": cache },
  });
}
