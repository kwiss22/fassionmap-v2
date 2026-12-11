"use client";

import { useEffect, useState } from "react";

type Candidate = { title: string; url: string; description: string; platform: string }; 
type Discovery = { items?: Candidate[]; summary?: string; suggestions?: string; updatedAt?: string; stale?: boolean; error?: string };
import Link from "next/link";
import { AIChip } from "@/components/ui/AIChip";

const cities = [
  { name: "Seoul", ko: "서울", themes: ["Streetwear", "Minimal", "Designer"], query: "서울 패션 인플루언서 데일리룩" },
  { name: "Busan", ko: "부산", themes: ["Casual", "Vintage", "Coastal"], query: "부산 패션 인플루언서 데일리룩" },
  { name: "Daegu", ko: "대구", themes: ["Classic", "Streetwear", "Casual"], query: "대구 패션 인플루언서 데일리룩" },
];

export default function Home() {
  const [selected, setSelected] = useState(0);
  const city = cities[selected];
  const [result, setResult] = useState<{ city: string; data: Discovery } | null>(null);
  const active = result?.city === city.name ? result.data : null;
  const [requested, setRequested] = useState<string | null>(null);
  useEffect(() => {
    if (requested !== city.name) return;
    const controller = new AbortController();
    const name = city.name;
    fetch("/api/city-creators?city=" + name.toLowerCase(), { signal: controller.signal })
      .then(async (response) => {
        const data: Discovery = await response.json();
        if (!controller.signal.aborted) setResult({ city: name, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ city: name, data: { error: "Unable to load sources" } });
      });
    return () => controller.abort();
  }, [city.name, requested]);
  return (
    <main className="mx-auto min-h-full max-w-4xl px-5 pb-12 pt-8 text-on-surface">
      <header className="flex items-center justify-between border-b border-black/10 pb-4">
        <Link href="/" className="text-2xl font-black tracking-tight">fashionmap.</Link>
        <Link href="/search" className="rounded-full border border-black/15 px-4 py-2 text-xs font-semibold">Search</Link>
      </header>
      <section className="py-7">
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-on-surface-variant">Discover / Korea</p>
        <h1 className="mt-2 text-4xl font-bold leading-tight tracking-tight">Style has a place.</h1>
        <p className="mt-2 text-sm text-on-surface-variant">Discover the people shaping local fashion.</p>
        <div className="mt-6 flex gap-2 overflow-x-auto" aria-label="Choose a city">
          {cities.map((c, i) => (
            <button key={c.name} type="button" aria-pressed={selected === i} onClick={() => { setSelected(i); setRequested(null); setResult(null); }}
              className={`shrink-0 rounded-full border border-black/15 px-5 py-3 text-sm font-semibold ${selected === i ? "bg-black text-white" : "bg-white text-black"}`}>
              {c.name}
            </button>
          ))}
        </div>
      </section>
      <section className="rounded-3xl bg-[#202820] p-6 text-white">
        <p className="text-xs uppercase tracking-widest text-white/70">City spotlight / {city.ko}</p>
        <h2 className="mt-3 text-5xl font-bold tracking-tight">{city.name}</h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {city.themes.map((theme) => <span key={theme} className="rounded-full border border-white/30 px-3 py-1 text-xs">{theme}</span>)}
        </div>
        <p className="mt-4 text-xs text-white/70">Suggested discovery topics, not measured trends.</p>
      </section>
      <section className="mt-8">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Local creators</h2><AIChip>AI curator</AIChip></div>
        <div className="mt-3 rounded-2xl border border-black/10 p-5">
          <p className="font-semibold">Discover creators in {city.name}</p>
          <p className="mt-2 text-sm text-on-surface-variant">Find public fashion creators with Google Search via Gemini. Results are research candidates, not verified residents or popularity rankings.</p>
          <div aria-live="polite" className="mt-4 space-y-3">
            {requested !== city.name && <button type="button" className="rounded-full bg-black px-5 py-3 text-sm font-semibold text-white" onClick={() => { setResult(null); setRequested(city.name); }}>Search {city.name} creators</button>}
            {requested === city.name && !active && <p className="text-sm">Finding public sources…</p>}
            {active?.summary && <div className="whitespace-pre-wrap text-sm leading-relaxed">{active.summary}</div>}
            {active?.suggestions && <iframe title="Google Search suggestions" sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={active.suggestions} className="h-32 w-full border-0" />}
            {active?.error && <p className="text-sm text-on-surface-variant">{active.error}. You can still use the search links below.</p>}
            {active?.updatedAt && <p className="text-xs text-on-surface-variant">{active.stale ? "Cached results" : "Last checked"}: {new Date(active.updatedAt).toLocaleDateString()}</p>}
            {active?.items?.length === 0 && <p className="text-sm">No matching sources found.</p>}
            {active?.items?.map((item) => (
              <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-black/10 p-4">
                <span className="text-xs uppercase tracking-wider text-on-surface-variant">{item.platform}</span>
                <h3 className="mt-1 font-semibold">{item.title}</h3>
                <p className="mt-1 line-clamp-3 text-sm text-on-surface-variant">{item.description}</p>
                <span className="mt-2 block text-xs font-semibold">Open original →</span>
              </a>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <a className="rounded-xl border border-black/15 p-3 text-center text-sm font-semibold" href={`https://www.google.com/search?q=${encodeURIComponent("site:instagram.com " + city.query)}`} target="_blank" rel="noopener noreferrer">Instagram search</a>
            <a className="rounded-xl border border-black/15 p-3 text-center text-sm font-semibold" href={`https://www.tiktok.com/search?q=${encodeURIComponent(city.query)}`} target="_blank" rel="noopener noreferrer">TikTok search</a>
          </div>
        </div>
      </section>
      <section className="mt-8">
        <h2 className="text-xl font-bold">Explore FashionMap</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[["/atlas-preview","World atlas"],["/feed","Fashion feed"],["/search?mode=ai","AI styling"],["/saved","Saved looks"]].map(([href,label]) => <Link key={href} href={href} className="rounded-2xl border border-black/10 p-5 text-sm font-semibold">{label} →</Link>)}
        </div>
      </section>
    </main>
  );
}
