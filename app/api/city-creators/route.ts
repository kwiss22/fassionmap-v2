import { z } from "zod";
import { assertAiDailyBudget } from "@/lib/ai/rate-limit";

const cities = { seoul: "서울", busan: "부산", daegu: "대구" } as const;
const citySchema = z.enum(["seoul", "busan", "daegu"]);
const schema = z.object({ candidates: z.array(z.object({
  content: z.object({ parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })) }).optional(),
  groundingMetadata: z.object({
    groundingChunks: z.array(z.object({ web: z.object({ uri: z.string(), title: z.string().optional() }).optional() })).optional(),
    searchEntryPoint: z.object({ renderedContent: z.string() }).optional(),
  }).optional(),
})).optional() });
export async function GET(request: Request) {
  const parsed = citySchema.safeParse(new URL(request.url).searchParams.get("city"));
  if (!parsed.success) return Response.json({ error: "Invalid city" }, { status: 400 });
  const key = process.env.GOOGLE_AI_API_KEY;
  if (!key) return Response.json({ error: "Gemini key not configured" }, { status: 503 });
  try {
    assertAiDailyBudget();
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      cache: "no-store", signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Use Google Search to find public fashion creators or fashion posts associated with " + cities[parsed.data] + ", South Korea, especially Instagram and TikTok. Explain evidence of city association, distinguish visitors from residents, do not invent handles or popularity statistics. Return a concise English answer with sourced findings. If evidence is weak, say so." }] }],
        tools: [{ google_search: {} }], generationConfig: { maxOutputTokens: 2048, temperature: 0.2 },
      }),
    });
    if (!response.ok) return Response.json({ error: "Gemini search unavailable (" + response.status + ")" }, { status: 502 });
    const data = schema.parse(await response.json()).candidates?.[0];
    const metadata = data?.groundingMetadata;
    const seen = new Set<string>();
    const items = (metadata?.groundingChunks ?? []).flatMap(({ web }) => {
      if (!web || seen.has(web.uri)) return [];
      try { if (new URL(web.uri).protocol !== "https:") return []; } catch { return []; }
      seen.add(web.uri);
      return [{ title: web.title || "Google Search source", url: web.uri, description: "", platform: "Google Search" }];
    });
    const summary = data?.content?.parts.filter(p => !p.thought).map(p => p.text ?? "").join("") ?? "";
    if (!items.length || !summary || !metadata?.searchEntryPoint?.renderedContent) return Response.json({ error: "No complete grounded results returned" }, { status: 502 });
    return Response.json({ items, summary, suggestions: metadata.searchEntryPoint.renderedContent, updatedAt: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Search temporarily unavailable" }, { status: 502 });
  }
}
