import { z } from "zod";

const cities = { seoul: "서울", busan: "부산", daegu: "대구" } as const;
const citySchema = z.enum(["seoul", "busan", "daegu"]);
const resultSchema = z.object({ title: z.string(), url: z.string().url(), description: z.string().optional() });
const responseSchema = z.object({ web: z.object({ results: z.array(resultSchema) }).optional() });
type Candidate = { title: string; url: string; description: string; platform: string };
const cache = new Map<string, { expires: number; items: Candidate[]; updatedAt: string }>();

export async function GET(request: Request) {
  const parsed = citySchema.safeParse(new URL(request.url).searchParams.get("city"));
  if (!parsed.success) return Response.json({ error: "Invalid city" }, { status: 400 });
  const city = cities[parsed.data];
  const cached = cache.get(parsed.data);
  if (cached && cached.expires > Date.now()) return Response.json({ items: cached.items, updatedAt: cached.updatedAt });
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return Response.json({ error: "Search provider not configured" }, { status: 503 });
  try {
    const items: Candidate[] = [];
    const seen = new Set<string>();
    for (const platform of ["instagram.com", "tiktok.com"]) {
      const endpoint = new URL("https://api.search.brave.com/res/v1/web/search");
      endpoint.searchParams.set("q", "site:" + platform + " " + city + " 패션 데일리룩 인플루언서");
      endpoint.searchParams.set("count", "10");
      endpoint.searchParams.set("country", "KR");
      endpoint.searchParams.set("search_lang", "ko");
      const response = await fetch(endpoint, { headers: { Accept: "application/json", "X-Subscription-Token": key }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error("Search provider unavailable");
      const data = responseSchema.parse(await response.json());
      for (const row of data.web?.results ?? []) {
        const url = new URL(row.url);
        if (url.protocol !== "https:" || !(url.hostname === platform || url.hostname === "www." + platform)) continue;
        const evidence = row.title + " " + (row.description ?? "");
        if (!evidence.includes(city) || !/패션|데일리룩|코디|fashion|outfit/i.test(evidence)) continue;
        const path = url.pathname.replace(/\/$/, "");
        if (platform === "instagram.com" && !/^\/(?:p|reel)\/[\w-]+$|^\/[\w.]+$/.test(path)) continue;
        if (platform === "instagram.com" && /^\/(explore|accounts|reels|about|stories|direct|p|reel)$/i.test(path)) continue;
        if (platform === "tiktok.com" && !/^\/@[\w.-]+(?:\/video\/\d+)?$/.test(path)) continue;
        const canonical = "https://www." + platform + path;
        if (seen.has(canonical)) continue;
        seen.add(canonical);
        items.push({ title: row.title, url: canonical, description: row.description ?? "", platform });
      }
    }
    const updatedAt = new Date().toISOString();
    cache.set(parsed.data, { expires: Date.now() + 86400000, items, updatedAt });
    return Response.json({ items, updatedAt });
  } catch {
    if (cached) return Response.json({ items: cached.items, updatedAt: cached.updatedAt, stale: true });
    return Response.json({ error: "Search temporarily unavailable" }, { status: 502 });
  }
}
