import { NextResponse } from "next/server";
export const revalidate = 300;
type Quote = { symbol:string; label:string; value:number; change:number; changePercent:number; sourceUrl:string };
async function quote(symbol:string,label:string,sourceUrl:string):Promise<Quote> {
 const url = "https://query1.finance.yahoo.com/v8/finance/chart/"+encodeURIComponent(symbol)+"?range=5d&interval=5m";
 const response=await fetch(url,{next:{revalidate:300},headers:{"User-Agent":"Mozilla/5.0 NasdaqIntelligence/1.0"}});
 if(!response.ok) throw new Error(symbol+" provider returned "+response.status);
 const json=await response.json(); const result=json?.chart?.result?.[0]; const meta=result?.meta;
 const raw=Number(meta?.regularMarketPrice); const previous=Number(meta?.chartPreviousClose??meta?.previousClose);
 if(!Number.isFinite(raw)||!Number.isFinite(previous)||previous<=0) throw new Error(symbol+" quote unavailable");
 const scale=symbol==="^TNX"?10:1; const value=raw/scale; const prev=previous/scale;
 return {symbol,label,value,change:value-prev,changePercent:((value-prev)/prev)*100,sourceUrl};
}
export async function GET(){ try {
 const [vix,dxy,yield10y,nq,es]=await Promise.all([
 quote("^VIX","VIX","https://www.cboe.com/tradable_products/vix/"),
 quote("DX-Y.NYB","DXY","https://www.theice.com/products/194/US-Dollar-Index-Futures"),
 quote("^TNX","US 10Y Yield","https://home.treasury.gov/resource-center/data-chart-center/interest-rates"),
 quote("NQ=F","Nasdaq 100 Futures","https://www.cmegroup.com/markets/equities/nasdaq/e-mini-nasdaq-100.html"),
 quote("ES=F","S&P 500 Futures","https://www.cmegroup.com/markets/equities/sp/e-mini-sandp500.html")
 ]);
 const relativeStrength=nq.changePercent-es.changePercent;
 const risk=(vix.value>=20?1:0)+(dxy.changePercent>0.25?1:0)+(yield10y.change>0.03?1:0)+(relativeStrength< -0.15?1:0);
 const positive=(vix.changePercent< -1?1:0)+(dxy.changePercent< -0.25?1:0)+(yield10y.change< -0.03?1:0)+(relativeStrength>0.15?1:0);
 const regime=risk>=3?"RISK-OFF BACKDROP":positive>=3?"RISK-ON BACKDROP":"MIXED / NEUTRAL";
 const regimeNote=regime==="RISK-OFF BACKDROP"?"Several cross-market inputs point to a more defensive backdrop. Watch for downside pressure, but wait for NQ price confirmation.":regime==="RISK-ON BACKDROP"?"Several inputs point to a more supportive risk backdrop. This does not guarantee upside; use NQ structure for execution.":"Cross-market signals are mixed or weak. Let price action, levels and scheduled catalysts lead.";
 const relativeNote=relativeStrength>0.15?"NQ is outperforming ES":relativeStrength< -0.15?"NQ is underperforming ES":"NQ and ES are moving broadly in line";
 return NextResponse.json({quotes:[vix,dxy,yield10y,nq,es],relativeStrength,relativeNote,regime,regimeNote,updatedAt:new Date().toISOString(),source:"Yahoo Finance; quotes may be delayed"});
 } catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Market data unavailable"},{status:502});}}