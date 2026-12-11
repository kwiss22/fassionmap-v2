"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AIChip } from "@/components/ui/AIChip";

type Candidate = { title: string; url: string; description: string; platform: string };
type Discovery = { items?: Candidate[]; summary?: string; suggestions?: string; updatedAt?: string; error?: string };
const cities = [
  { name: "Seoul", ko: "서울", index: "01", color: "#263e36" },
  { name: "Busan", ko: "부산", index: "02", color: "#304b60" },
  { name: "Daegu", ko: "대구", index: "03", color: "#654738" },
];
export default function Home() {
  const [selected, setSelected] = useState(0);
  const [results, setResults] = useState<Record<string, Discovery>>({});
  const [retry, setRetry] = useState(0);
  const [saved, setSaved] = useState<string[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);
  const city = cities[selected];
  const active = results[city.name];
  useEffect(() => {
    try { const value: unknown = JSON.parse(localStorage.getItem("fashionmap-discovery-saved") || "[]"); if (Array.isArray(value)) setSaved(value.filter((v): v is string => typeof v === "string")); } catch {}
  }, []);
  useEffect(() => {
    if (active) return;
    const controller = new AbortController();
    const name = city.name;
    fetch("/api/city-creators?city=" + name.toLowerCase(), { signal: controller.signal })
      .then(async response => {
        const data: Discovery = await response.json();
        if (!controller.signal.aborted) setResults(prev => ({ ...prev, [name]: data }));
      }).catch(() => {
        if (!controller.signal.aborted) setResults(prev => ({ ...prev, [name]: { error: "Could not load discovery." } }));
      });
    return () => controller.abort();
  }, [city.name, active, retry]);
  function toggleSave(url: string) {
    const next = saved.includes(url) ? saved.filter(v => v !== url) : [...saved, url];
    setSaved(next);
    try { localStorage.setItem("fashionmap-discovery-saved", JSON.stringify(next)); } catch {}
  }
  const items = (active?.items ?? []).filter(item => !onlySaved || saved.includes(item.url));
  return (
    <main className="mx-auto min-h-full max-w-5xl bg-[#f8f7f3] px-4 pb-12 pt-5 text-[#181c18] sm:px-8">
      <header className="flex items-center justify-between border-b border-black/10 pb-4">
        <Link href="/" className="text-2xl font-black tracking-[-.07em]">fashionmap<span className="text-[#70856d]">.</span></Link>
        <Link href="/atlas-preview" className="rounded-full border border-black/15 px-4 py-2 text-xs font-semibold">◎ World atlas</Link>
      </header>
      <div className="flex items-center justify-between pt-5"><span className="text-[11px] font-semibold uppercase tracking-[.2em] text-[#687267]">South Korea · Discover</span><span className="text-xs text-[#687267]">City edition</span></div>
      <div className="mt-4 grid grid-cols-3 gap-2" aria-label="Choose a city">
        {cities.map((c,i) => <button key={c.name} type="button" aria-pressed={i===selected} onClick={()=>{setSelected(i);setOnlySaved(false);}} className={`rounded-xl px-2 py-3 text-left transition-colors sm:px-5 ${i===selected?"bg-[#181c18] text-white":"bg-white text-[#181c18] border border-black/10"}`}><span className="block text-[10px] opacity-70">{c.ko}</span><span className="block text-sm font-bold sm:text-base">{c.name}</span></button>)}
      </div>
      <section className="relative mt-4 overflow-hidden rounded-[24px] p-6 text-white sm:p-10" style={{backgroundColor:city.color}}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-12 h-56 w-56 rounded-full border border-white/20"><div className="absolute inset-6 rounded-full border border-white/20"/><div className="absolute inset-12 rounded-full border border-white/20"/></div>
        <p className="relative text-[10px] font-semibold uppercase tracking-[.25em] text-white/75">The local edit / {city.index}</p>
        <h1 className="relative mt-8 text-5xl font-semibold tracking-[-.06em] sm:text-7xl">{city.name}<span className="text-white/50">.</span></h1>
        <p className="relative mt-2 max-w-xs text-sm text-white/85">Discover fashion culture through the people and stories connected to this city.</p>
        <div className="relative mt-6 flex items-center gap-2 text-xs"><span className="h-2 w-2 rounded-full bg-[#d4efaa]"/> City discovery</div>
      </section>
      <nav aria-label="Discovery views" className="mt-6 flex gap-6 border-b border-black/10 text-sm font-semibold">
        <button type="button" aria-pressed={!onlySaved} onClick={()=>setOnlySaved(false)} className={`pb-3 ${!onlySaved?"border-b-2 border-black":"text-[#687267]"}`}>Discover</button>
        <button type="button" aria-pressed={onlySaved} onClick={()=>setOnlySaved(true)} className={`pb-3 ${onlySaved?"border-b-2 border-black":"text-[#687267]"}`}>Saved sources</button>
      </nav>
      <section className="mt-5" aria-live="polite">
        <div className="flex items-center justify-between gap-2"><h2 className="text-xl font-bold tracking-tight">{onlySaved?"Saved in "+city.name:"Explore "+city.name}</h2><AIChip>AI discovery</AIChip></div>
        <p className="mt-1 text-xs leading-relaxed text-[#687267]">Public fashion research sources. Creator identity, location and popularity are not independently verified.</p>
        {!active && <div role="status" className="mt-4 grid gap-3 sm:grid-cols-2">{[0,1].map(i=><div key={i} className="animate-pulse rounded-2xl bg-white p-5"><div className="h-3 w-20 rounded bg-black/10"/><div className="mt-4 h-5 w-4/5 rounded bg-black/10"/><div className="mt-2 h-3 w-3/5 rounded bg-black/5"/></div>)}<span className="sr-only">Loading city discovery</span></div>}
        {active?.error && <div className="mt-4 rounded-2xl bg-white p-5"><h3 className="font-semibold">Discovery unavailable</h3><p className="mt-2 text-sm text-[#687267]">{active.error}</p><button type="button" onClick={()=>{setResults(prev=>{const next={...prev};delete next[city.name];return next;});setRetry(v=>v+1);}} className="mt-4 rounded-full bg-[#181c18] px-4 py-2 text-xs font-semibold text-white">Try again</button></div>}
        {active?.summary && !onlySaved && <details className="mt-4 rounded-2xl bg-white p-4"><summary className="cursor-pointer text-sm font-semibold">AI city notes</summary><p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{active.summary}</p></details>}
        {active?.updatedAt && <p className="mt-3 text-[11px] text-[#687267]">Retrieved {new Date(active.updatedAt).toLocaleDateString()}</p>}
        {active && !active.error && items.length===0 && <p className="mt-4 rounded-2xl bg-white p-5 text-sm">{onlySaved?"No saved sources for this city.":"No matching sources returned."}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {items.map((item,i)=><article key={item.url} className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-[10px] font-semibold uppercase tracking-widest text-[#687267]">Source / {String(i+1).padStart(2,"0")}</span><button type="button" aria-label={saved.includes(item.url)?"Remove saved source":"Save source"} aria-pressed={saved.includes(item.url)} onClick={()=>toggleSave(item.url)} className="rounded-full border border-black/10 px-3 py-2 text-lg leading-none">{saved.includes(item.url)?"♥":"♡"}</button></div><h3 className="mt-3 text-base font-bold leading-snug">{item.title}</h3>{item.description&&<p className="mt-2 text-sm text-[#687267]">{item.description}</p>}<a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-xs font-semibold underline underline-offset-4">View source ↗</a></article>)}
        </div>
        {active?.suggestions && !onlySaved && <iframe title="Google Search suggestions" sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={active.suggestions} className="mt-4 h-32 w-full border-0"/>}
      </section>
      <section className="mt-8 border-t border-black/10 pt-5"><h2 className="text-lg font-bold">Your style tools</h2><div className="mt-3 grid grid-cols-2 gap-2">{[["/atlas-preview","World atlas"],["/feed","Fashion feed"],["/search?mode=ai","AI styling"],["/saved","Saved looks"]].map(([href,label])=><Link key={href} href={href} className="rounded-xl bg-white p-4 text-sm font-semibold">{label} ↗</Link>)}</div></section>
    </main>
  );
}
