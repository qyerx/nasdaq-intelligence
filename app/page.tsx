"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, ExternalLink, Activity, Radio, TrendingUp, Gauge, ArrowUpRight, ArrowDownRight, Minus, CalendarDays } from "lucide-react";
import { UNIVERSE } from "@/lib/universe";

type Article = { uuid:string; title:string; description:string; url:string; source:string; published_at:string; entities:string[]; sentiment:"Bullish"|"Bearish"|"Neutral"; impact:number };
type Quote = { symbol:string; label:string; value:number; change:number; changePercent:number; sourceUrl:string; observedAt:string|null; marketState:string|null };
type MarketFactor = { label:string; value:string; signal:"RISK-ON"|"RISK-OFF"|"NEUTRAL"; detail:string };
type MarketContext = { quotes:Quote[]; relativeStrength:number; relativeNote:string; regime:string; regimeNote:string; confidence:"STRONG"|"MODERATE"|"LOW"; factors:MarketFactor[]; updatedAt:string; source:string };
type FredSeries = { id:string; label:string; unit:string; latest:number; previous:number|null; change:number|null; observationDate:string; previousDate:string|null };
type FredData = { series:FredSeries[]; updatedAt:string; source:string; note:string };
type EconomicEvent = { id:string; date:string; timeET:string; name:string; impact:string; category:string; note:string; source:string; url:string };
type EconomicIndicator = { id:string; label:string; unit:string; context:string; latest:number|null; previous:number|null; change:number|null; date:string|null };
type EconomicData = { events:EconomicEvent[]; indicators:EconomicIndicator[]; updatedAt:string; note:string };
export default function Home() {
  const [articles,setArticles] = useState<Article[]>([]);
  const [ticker,setTicker] = useState("ALL");
  const [query,setQuery] = useState("");
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [updated,setUpdated] = useState("");
  const [market,setMarket] = useState<MarketContext|null>(null);
  const [marketError,setMarketError] = useState("");
  const [fred,setFred] = useState<FredData|null>(null);
  const [fredError,setFredError] = useState("");
  const [economic,setEconomic] = useState<EconomicData|null>(null);
  const [economicError,setEconomicError] = useState("");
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
  const loadFred = useCallback(async () => {
    try {
      const r = await fetch("/api/fred",{cache:"no-store"});
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "FRED data unavailable");
      setFred(data); setFredError("");
    } catch(e:any) { setFredError(e.message || "FRED data unavailable"); }
  },[]);
  useEffect(()=>{ loadFred(); const id=setInterval(loadFred,3600000); return ()=>clearInterval(id); },[loadFred]);
  const loadEconomic = useCallback(async () => {
    try {
      const r = await fetch("/api/economic-events",{cache:"no-store"});
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Economic calendar unavailable");
      setEconomic(data); setEconomicError("");
    } catch(e:any) { setEconomicError(e.message || "Economic calendar unavailable"); }
  },[]);
  useEffect(()=>{ loadEconomic(); const id=setInterval(loadEconomic,3600000); return ()=>clearInterval(id); },[loadEconomic]);
  const filtered = useMemo(()=>articles.filter(a => `${a.title} ${a.description} ${a.entities.join(" ")}`.toLowerCase().includes(query.toLowerCase())),[articles,query]);
  const time = (v:string)=> v ? new Date(v).toLocaleString() : "";
  return <main className="shell">
    <header className="top"><div className="brand"><div className="mark"><TrendingUp size={23} strokeWidth={2.5}/></div><div><div className="brandname">NASDAQ <span>INTELLIGENCE</span></div><div className="sub">MARKET INTELLIGENCE PLATFORM</div></div></div><div className="live"><i/> AUTO MONITOR</div></header>
    <section className="hero"><div><div className="eyebrow"><span className="eyebrow-line"/> NASDAQ-100 <span className="eyebrow-dot">/</span> NEWS FLOW</div><h1>See the signal.<br/><em>Ignore the noise.</em></h1><p>Market-moving company news, directional context and event significance — in one clear view.</p></div><div className="stat"><div className="stat-icon"><Activity size={17}/></div><b>{articles.length.toString().padStart(2,"0")}</b><span>STORIES LOADED</span></div></section>
    <section className="market-section">
      <div className="market-heading"><div><span className="eyebrow"><span className="eyebrow-line"/> INTRADAY MARKET CONTEXT</span><h2>Cross-market dashboard</h2></div><span className="market-updated"><Radio size={12}/> {market ? `UPDATED ${time(market.updatedAt)}` : "LOADING MARKET DATA"}</span></div>
      {market ? <>
        <div className="regime-banner"><div className="regime-icon"><Gauge size={17}/></div><div><strong>{market.regime} <span className="regime-confidence">· {market.confidence} CONVICTION</span></strong><p>{market.regimeNote}</p></div></div>
        <div className="factor-panel"><div className="factor-heading"><span className="context-title">WHAT IS DRIVING THE BACKDROP?</span><span>4 FACTORS</span></div><div className="factor-grid">{market.factors.map(f=><div className="factor-row" key={f.label}><div><strong>{f.label}</strong><small>{f.detail}</small></div><div className="factor-reading">{f.value}</div><span className={`factor-signal ${f.signal.toLowerCase()}`}>{f.signal}</span></div>)}</div></div>
        <div className="macro-grid">{market.quotes.map(q=>{const Icon=q.changePercent>0.01?ArrowUpRight:q.changePercent< -0.01?ArrowDownRight:Minus;const digits=q.symbol==="^TNX"?3:2;return <div className="macro-card" key={q.symbol}><div className="macro-label">{q.label}<span>{q.symbol}</span></div><strong>{q.value.toFixed(digits)}{q.symbol==="^TNX"?"%":""}</strong><div className={q.changePercent>0?"macro-up":q.changePercent<0?"macro-down":"macro-flat"}><Icon size={13}/>{q.change>0?"+":""}{q.change.toFixed(digits)} · {q.changePercent>0?"+":""}{q.changePercent.toFixed(2)}%</div><small className="quote-time">{q.observedAt ? `QUOTE · ${new Date(q.observedAt).toLocaleString()}` : "QUOTE TIME UNAVAILABLE"}</small></div>;})}</div>
        <div className="relative-card"><div><span className="context-title">RELATIVE STRENGTH · NQ VS ES</span><strong>{market.relativeNote}</strong><p>Spread: {market.relativeStrength>0?"+":""}{market.relativeStrength.toFixed(2)} percentage points today. Positive means NQ is outperforming ES.</p></div><span className={market.relativeStrength>0.15?"vix-down":market.relativeStrength< -0.15?"vix-up":"vix-flat"}>{market.relativeStrength>0?"+":""}{market.relativeStrength.toFixed(2)} pp</span></div>
      </> : <div className="market-error">{marketError || "Loading cross-market data…"}{marketError && <button onClick={loadMarket}>RETRY</button>}</div>}
      <div className="macro-calendar"><div className="calendar-icon"><CalendarDays size={17}/></div><div><strong>MACRO EVENT CHECK</strong><p>Check CPI, PCE, NFP, FOMC and jobless-claims releases before entering. Official calendars:</p><div className="calendar-links"><a href="https://www.bls.gov/schedule/news_release/" target="_blank" rel="noreferrer">BLS · Jobs & CPI <ExternalLink size={11}/></a><a href="https://www.bea.gov/news/schedule" target="_blank" rel="noreferrer">BEA · PCE & GDP <ExternalLink size={11}/></a><a href="https://www.federalreserve.gov/newsevents/calendar.htm" target="_blank" rel="noreferrer">Federal Reserve <ExternalLink size={11}/></a></div></div></div>
      <div className="market-footnote">Yahoo Finance quotes may be delayed. Five-minute refresh does not mean exchange-real-time data. Regime is a heuristic context summary, not a trading signal.</div>
    </section>
    <section className="market-section fred-section">
      <div className="market-heading"><div><span className="eyebrow"><span className="eyebrow-line"/> MACRO DATA · FRED</span><h2>Rates & dollar backdrop</h2></div><span className="market-updated">{fred ? `LATEST DATA ${time(fred.updatedAt)}` : "LOADING FRED DATA"}</span></div>
      {fred ? <div className="macro-grid">{fred.series.map(item=><div className="macro-card" key={item.id}><div className="macro-label">{item.label}<span>{item.id}</span></div><strong>{item.latest.toFixed(item.unit==="index"?2:3)}{item.unit==="%"?"%":item.unit==="pp"?" pp":""}</strong><div className={item.change===null?"macro-flat":item.change>0?"macro-up":item.change<0?"macro-down":"macro-flat"}>{item.change===null?"NO PRIOR VALUE":`${item.change>0?"+":""}${item.change.toFixed(3)} ${item.unit} vs prior observation`}</div><small className="fred-date">OBSERVATION · {item.observationDate}</small></div>)}</div> : <div className="market-error">{fredError || "Loading official macro observations…"}{fredError && <button onClick={loadFred}>RETRY</button>}</div>}
      <div className="market-footnote">{fred?.note || "FRED observations are official macro data, not real-time intraday quotes. Values update as each series is published."} · Source: Federal Reserve Bank of St. Louis.</div>
    </section>
    <section className="market-section economic-section">
      <div className="market-heading"><div><span className="eyebrow"><span className="eyebrow-line"/> EVENT INTELLIGENCE · US ECONOMY</span><h2>Economic release radar</h2></div><span className="market-updated">{economic ? `UPDATED ${time(economic.updatedAt)}` : "LOADING EVENT CALENDAR"}</span></div>
      {economic ? <>
        <div className="event-grid">{economic.events.map(event=><article className="event-card" key={event.id}>
          <div className="event-top"><span className="event-category">{event.category}</span><span className={`event-impact ${event.impact.toLowerCase()}`}>{event.impact} IMPACT</span></div>
          <strong>{event.name}</strong>
          <div className="event-date">{new Date(event.date+"T12:00:00Z").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric",timeZone:"UTC"})} · {event.timeET} ET</div>
          <p>{event.note}</p>
          <a href={event.url} target="_blank" rel="noreferrer">OFFICIAL SOURCE <ExternalLink size={11}/></a>
        </article>)}</div>
        <div className="indicator-heading"><span className="context-title">LATEST OFFICIAL MACRO READINGS</span><span>ACTUAL VS PREVIOUS OBSERVATION</span></div>
        <div className="macro-grid">{economic.indicators.map(item=><div className="macro-card" key={item.id}>
          <div className="macro-label">{item.label}<span>{item.id}</span></div>
          <strong>{item.latest===null?"—":item.latest.toLocaleString("en-US",{maximumFractionDigits:2})}{item.unit==="%"?"%":""}</strong>
          <div className={item.change===null?"macro-flat":item.change>0?"macro-up":item.change<0?"macro-down":"macro-flat"}>{item.change===null?"NO PRIOR VALUE":`${item.change>0?"+":""}${item.change.toLocaleString("en-US",{maximumFractionDigits:2})} vs previous`}</div>
          <small className="fred-date">{item.date ? `OBSERVATION · ${item.date}` : "OBSERVATION DATE UNAVAILABLE"}</small>
          <small className="indicator-context">{item.context}</small>
        </div>)}</div>
      </> : <div className="market-error">{economicError || "Loading official release dates…"}{economicError && <button onClick={loadEconomic}>RETRY</button>}</div>}
      <div className="market-footnote">{economic?.note || "Upcoming release dates and latest official macro observations."} Times are shown in US Eastern Time. Actual-vs-consensus surprise will require a reliable forecast source.</div>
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