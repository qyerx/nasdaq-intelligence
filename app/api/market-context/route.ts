import { NextResponse } from "next/server";
export const revalidate = 300;
type Quote = { symbol:string; label:string; value:number; change:number; changePercent:number; sourceUrl:string; observedAt:string|null; marketState:string|null };
async function quote(symbol:string,label:string,sourceUrl:string):Promise<Quote> {
 const url = "https://query1.finance.yahoo.com/v8/finance/chart/"+encodeURIComponent(symbol)+"?range=5d&interval=5m";
 const response=await fetch(url,{next:{revalidate:300},headers:{"User-Agent":"Mozilla/5.0 NasdaqIntelligence/1.0"}});
 if(!response.ok) throw new Error(symbol+" provider returned "+response.status);
 const json=await response.json(); const result=json?.chart?.result?.[0]; const meta=result?.meta;
 const raw=Number(meta?.regularMarketPrice); const previous=Number(meta?.chartPreviousClose??meta?.previousClose);
 if(!Number.isFinite(raw)||!Number.isFinite(previous)||previous<=0) throw new Error(symbol+" quote unavailable");
 const scale=symbol==="^TNX"?10:1; const value=raw/scale; const prev=previous/scale;
 const observedAt = Number.isFinite(Number(meta?.regularMarketTime)) ? new Date(Number(meta.regularMarketTime) * 1000).toISOString() : null;\n return {symbol,label,value,change:value-prev,changePercent:((value-prev)/prev)*100,sourceUrl,observedAt,marketState:typeof meta?.marketState === "string" ? meta.marketState : null};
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
 const factors=[
  {label:"VIX",value:vix.value.toFixed(2),signal:vix.value>=20?"RISK-OFF":vix.value<=15?"RISK-ON":"NEUTRAL",detail:vix.value>=20?"Elevated volatility":vix.value<=15?"Low volatility":"Mid-range volatility"},
  {label:"DXY",value:(dxy.changePercent>0?"+":"")+dxy.changePercent.toFixed(2)+"%",signal:dxy.changePercent>0.15?"RISK-OFF":dxy.changePercent< -0.15?"RISK-ON":"NEUTRAL",detail:"Daily dollar move"},
  {label:"US 10Y",value:(yield10y.change>0?"+":"")+yield10y.change.toFixed(3)+" pp",signal:yield10y.change>0.02?"RISK-OFF":yield10y.change< -0.02?"RISK-ON":"NEUTRAL",detail:"Change in yield"},
  {label:"NQ vs ES",value:(relativeStrength>0?"+":"")+relativeStrength.toFixed(2)+" pp",signal:relativeStrength>0.15?"RISK-ON":relativeStrength< -0.15?"RISK-OFF":"NEUTRAL",detail:"Nasdaq relative strength"}
 ];
 const risk=factors.filter(f=>f.signal==="RISK-OFF").length;
 const positive=factors.filter(f=>f.signal==="RISK-ON").length;
 const score=positive-risk;
 const regime=score>=2?"RISK-ON BACKDROP":score<=-2?"RISK-OFF BACKDROP":"MIXED / NEUTRAL";
 const confidence=Math.abs(score)>=3?"STRONG":Math.abs(score)===2?"MODERATE":"LOW";
 const regimeNote=regime==="RISK-OFF BACKDROP"?"More inputs point to a defensive backdrop. Look for downside confirmation in NQ price action.":regime==="RISK-ON BACKDROP"?"More inputs point to a supportive risk backdrop. Look for upside confirmation in NQ price action.":"Inputs are balanced or neutral. Use price structure and scheduled catalysts as the primary guide.";
 const relativeNote=relativeStrength>0.15?"NQ is outperforming ES":relativeStrength< -0.15?"NQ is underperforming ES":"NQ and ES are moving broadly in line";
 return NextResponse.json({quotes:[vix,dxy,yield10y,nq,es],relativeStrength,relativeNote,regime,regimeNote,confidence,factors,updatedAt:new Date().toISOString(),source:"Yahoo Finance; quotes may be delayed"});
 } catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Market data unavailable"},{status:502});}}