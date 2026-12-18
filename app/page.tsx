"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, ExternalLink, Activity, Radio, TrendingUp, Gauge, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { UNIVERSE } from "@/lib/universe";

type Article = { uuid:string; title:string; description:string; url:string; source:string; published_at:string; entities:string[]; sentiment:"Bullish"|"Bearish"|"Neutral"; impact:number };
type MarketContext = { value:number; change:number; changePercent:number; regime:string; direction:string; meaning:string; dayNote:string; updatedAt:string; sourceUrl:string };
export default function Home() {
  const [articles,setArticles] = useState<Article[]>([]);
  const [ticker,setTicker] = useState("ALL");
  const [query,setQuery] = useState("");
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [updated,setUpdated] = useState("");
  const [market,setMarket] = useState<MarketContext|null>(null);
  const [marketError,setMarketError] = useState("");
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
  const loadMarket = useCallback(async () => {
    try {
      const r = await fetch("/api/market-context",{cache:"no-store"});
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Market data unavailable");
      setMarket(data); setMarketError("");
    } catch(e:any) { setMarketError(e.message || "VIX unavailable"); }
  },[]);
  useEffect(()=>{ load(); const id=setInterval(load,300000); return ()=>clearInterval(id); },[load]);
  useEffect(()=>{ loadMarket(); const id=setInterval(loadMarket,300000); return ()=>clearInterval(id); },[loadMarket]);
  const filtered = useMemo(()=>articles.filter(a => `${a.title} ${a.description} ${a.entities.join(" ")}`.toLowerCase().includes(query.toLowerCase())),[articles,query]);
  const time = (v:string)=> v ? new Date(v).toLocaleString() : "";
  const VixIcon = market && market.changePercent > 1 ? ArrowUpRight : market && market.changePercent < -1 ? ArrowDownRight : Minus;
  return <main className="shell">
    <header className="top"><div className="brand"><div className="mark"><TrendingUp size={23} strokeWidth={2.5}/></div><div><div className="brandname">NASDAQ <span>INTELLIGENCE</span></div><div className="sub">MARKET INTELLIGENCE PLATFORM</div></div></div><div className="live"><i/> LIVE MONITOR</div></header>
    <section className="hero"><div><div className="eyebrow"><span className="eyebrow-line"/> NASDAQ-100 <span className="eyebrow-dot">/</span> NEWS FLOW</div><h1>See the signal.<br/><em>Ignore the noise.</em></h1><p>Market-moving company news, directional context and event significance — in one clear view.</p></div><div className="stat"><div className="stat-icon"><Activity size={17}/></div><b>{articles.length.toString().padStart(2,"0")}</b><span>STORIES LOADED</span></div></section>
    <section className="market-section">
      <div className="market-heading"><div><span className="eyebrow"><span className="eyebrow-line"/> DAILY MARKET CONTEXT</span><h2>Volatility snapshot</h2></div><span className="market-updated"><Radio size={12}/> {market ? `UPDATED ${time(market.updatedAt)}` : "LOADING MARKET DATA"}</span></div>
      {market ? <div className="market-grid">
        <div className="vix-card"><div className="vix-label"><Gauge size={15}/> CBOE VOLATILITY INDEX <span>· VIX</span></div><div className="vix-value-row"><strong>{market.value.toFixed(2)}</strong><span className={market.changePercent>0?"vix-up":market.changePercent<0?"vix-down":"vix-flat"}><VixIcon size={15}/>{market.change>0?"+":""}{market.change.toFixed(2)} ({market.changePercent>0?"+":""}{market.changePercent.toFixed(2)}%)</span></div><div className="vix-bottom"><span className="regime">{market.regime}</span><span className="vix-caption">{market.direction} VS PREVIOUS CLOSE</span></div></div>
        <div className="context-card"><div className="context-title"><span className="context-dot"/> WHAT IT MEANS</div><p>{market.meaning}</p><div className="day-note">{market.dayNote}</div></div>
      </div> : <div className="market-error">{marketError || "Loading VIX data…"}{marketError && <button onClick={loadMarket}>RETRY</button>}</div>}
      <div className="market-footnote">VIX measures roughly 30-day expected S&amp;P 500 volatility — not market direction or a direct NQ signal. <a href="https://www.cboe.com/insights/posts/what-the-vix-and-vix-1-d-indices-attempt-to-measure-and-how-they-differ/" target="_blank" rel="noreferrer">HOW TO READ THE VIX <ExternalLink size={11}/></a></div>
    </section>
    <section className="toolbar"><div className="search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search headlines, companies, tickers..."/></div><button className="refresh" onClick={()=>{load();loadMarket();}} disabled={loading}><RefreshCw size={15} className={loading?"spin":""}/>{loading?"UPDATING":"REFRESH"}</button></section>
    <section className="filters"><button className={ticker==="ALL"?"selected":""} onClick={()=>setTicker("ALL")}>ALL COMPANIES</button>{UNIVERSE.slice(0,20).map(([s])=><button key={s} className={ticker===s?"selected":""} onClick={()=>setTicker(s)}>{s}</button>)}<select value={ticker} onChange={e=>setTicker(e.target.value)} aria-label="Select company"><option value="ALL">All tickers…</option>{UNIVERSE.map(([s,n])=><option key={s} value={s}>{s} · {n}</option>)}</select></section>
    <div className="feedhead"><div><span className="eyebrow"><span className="eyebrow-line"/> INTELLIGENCE FEED</span><h2>Latest developments</h2></div><span className="updated"><Radio size={13}/> {updated?`UPDATED ${time(updated)}`:"WAITING FOR DATA"}</span></div>
    {error && <div className="error"><b>Feed unavailable</b><span>{error}</span><small>Set MARKETAUX_API_TOKEN in your deployment environment to activate live news.</small></div>}
    <section className="feed">{filtered.map(a=><article className="story" key={a.uuid}><div className="storytop"><span className="ticker">{a.entities.slice(0,4).join(" · ") || "NASDAQ-100"}</span><span className="date">{time(a.published_at)}</span></div><h3><a href={a.url} target="_blank" rel="noreferrer">{a.title}<ExternalLink size={14}/></a></h3>{a.description&&<p>{a.description}</p>}<div className="storyfoot"><span className="source">{a.source || "NEWS SOURCE"}</span><span className={`sentiment ${a.sentiment.toLowerCase()}`}>{a.sentiment.toUpperCase()}</span><span className="impact">IMPACT <b>{a.impact}/10</b></span></div></article>)}
    {!error && !loading && filtered.length===0 && <div className="empty">No stories found for this filter.</div>}</section>
    <footer><span>NASDAQ INTELLIGENCE · PRIVATE TERMINAL</span><span>News sentiment and impact are heuristic estimates, not trading signals.</span></footer>
  </main>;
}