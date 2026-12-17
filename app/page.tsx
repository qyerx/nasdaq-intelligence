 "use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, ExternalLink, Activity, Radio } from "lucide-react";
import { UNIVERSE } from "@/lib/universe";

type Article = { uuid:string; title:string; description:string; url:string; source:string; published_at:string; entities:string[]; sentiment:"Bullish"|"Bearish"|"Neutral"; impact:number };
export default function Home() {
  const [articles,setArticles] = useState<Article[]>([]);
  const [ticker,setTicker] = useState("ALL");
  const [query,setQuery] = useState("");
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [updated,setUpdated] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const r = await fetch(`/api/news${ticker==="ALL"?"":`?ticker=${ticker}`}`,{cache:"no-store"});
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "News request failed");
      setArticles(data.articles || []); setUpdated(data.fetched_at || new Date().toISOString());
    } catch(e:any) { setError(e.message || "Unknown error"); }
    finally { setLoading(false); }
  },[ticker]);
  useEffect(()=>{ load(); const id=setInterval(load,60000); return ()=>clearInterval(id); },[load]);
  const filtered = useMemo(()=>articles.filter(a => `${a.title} ${a.description} ${a.entities.join(" ")}`.toLowerCase().includes(query.toLowerCase())),[articles,query]);
  const time = (v:string)=> v ? new Date(v).toLocaleString() : "";
  return <main className="shell">
    <header className="top"><div className="brand"><div className="mark">N</div><div><div className="brandname">NASDAQ <span>INTELLIGENCE</span></div><div className="sub">MARKET NEWS TERMINAL</div></div></div><div className="live"><i/> LIVE MONITOR</div></header>
    <section className="hero"><div><div className="eyebrow">NASDAQ-100 / NEWS FLOW</div><h1>Market intelligence.<br/><em>Without the noise.</em></h1><p>Company news, directional context and event significance in one feed.</p></div><div className="stat"><Activity size={18}/><b>{articles.length.toString().padStart(2,"0")}</b><span>STORIES LOADED</span></div></section>
    <section className="toolbar"><div className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search headlines, companies, tickers..."/></div><button className="refresh" onClick={load} disabled={loading}><RefreshCw size={15} className={loading?"spin":""}/>{loading?"UPDATING":"REFRESH"}</button></section>
    <section className="filters"><button className={ticker==="ALL"?"selected":""} onClick={()=>setTicker("ALL")}>ALL COMPANIES</button>{UNIVERSE.slice(0,20).map(([s])=><button key={s} className={ticker===s?"selected":""} onClick={()=>setTicker(s)}>{s}</button>)}<select value={ticker} onChange={e=>setTicker(e.target.value)} aria-label="Select company"><option value="ALL">All tickers…</option>{UNIVERSE.map(([s,n])=><option key={s} value={s}>{s} · {n}</option>)}</select></section>
    <div className="feedhead"><div><span className="eyebrow">INTELLIGENCE FEED</span><h2>Latest developments</h2></div><span className="updated"><Radio size={13}/> {updated?`UPDATED ${time(updated)}`:"WAITING FOR DATA"}</span></div>
    {error && <div className="error"><b>Feed unavailable</b><span>{error}</span><small>Set MARKETAUX_API_TOKEN in your deployment environment to activate live news.</small></div>}
    <section className="feed">{filtered.map(a=><article className="story" key={a.uuid}><div className="storytop"><span className="ticker">{a.entities.slice(0,4).join(" · ") || "NASDAQ-100"}</span><span className="date">{time(a.published_at)}</span></div><h3><a href={a.url} target="_blank" rel="noreferrer">{a.title}<ExternalLink size={14}/></a></h3>{a.description&&<p>{a.description}</p>}<div className="storyfoot"><span className="source">{a.source || "NEWS SOURCE"}</span><span className={`sentiment ${a.sentiment.toLowerCase()}`}>{a.sentiment.toUpperCase()}</span><span className="impact">IMPACT <b>{a.impact}/10</b></span></div></article>)}
    {!error && !loading && filtered.length===0 && <div className="empty">No stories found for this filter.</div>}</section>
    <footer><span>NASDAQ INTELLIGENCE · PRIVATE TERMINAL</span><span>News sentiment and impact are heuristic estimates, not trading signals.</span></footer>
  </main>;
}