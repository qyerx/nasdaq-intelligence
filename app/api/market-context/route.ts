import { NextResponse } from "next/server";

export const revalidate = 300;

export async function GET() {
  try {
    const response = await fetch("https://query1.finance.yahoo.com/v8/finance/chart/%5EVIX?range=5d&interval=1d", {
      next: { revalidate: 300 },
      headers: { "User-Agent": "Mozilla/5.0 NasdaqIntelligence/1.0" }
    });
    if (!response.ok) throw new Error(`Market data provider returned ${response.status}`);
    const json = await response.json();
    const result = json?.chart?.result?.[0];
    const meta = result?.meta;
    const value = Number(meta?.regularMarketPrice);
    const previous = Number(meta?.chartPreviousClose ?? meta?.previousClose);
    if (!Number.isFinite(value) || !Number.isFinite(previous) || previous <= 0) {
      throw new Error("VIX quote is unavailable");
    }
    const change = value - previous;
    const changePercent = (change / previous) * 100;
    let regime = "NORMAL";
    let meaning = "Volatility expectations are relatively contained. Do not assume a directional edge; focus on price structure and scheduled catalysts.";
    if (value < 15) {
      regime = "LOW VOLATILITY";
      meaning = "The options market is pricing relatively subdued S&P 500 volatility. Moves may be more orderly, but breakouts can still fail.";
    } else if (value < 20) {
      regime = "MODERATE";
      meaning = "A fairly typical volatility backdrop. Watch whether volatility expands around data releases and the US open.";
    } else if (value < 30) {
      regime = "ELEVATED";
      meaning = "Options imply a more unsettled market. For NQ/MNQ, be alert to faster swings, wider rotations and sharper reactions.";
    } else {
      regime = "HIGH VOLATILITY";
      meaning = "A stressed volatility regime. Expect a higher risk of abrupt moves and whipsaws; reduce assumptions about normal ranges.";
    }
    const direction = changePercent > 1 ? "VIX RISING" : changePercent < -1 ? "VIX FALLING" : "VIX FLAT";
    const dayNote = changePercent > 1
      ? "Volatility is increasing versus the previous close; risk appetite may be deteriorating, but this is not a standalone short signal."
      : changePercent < -1
      ? "Volatility is easing versus the previous close; risk pressure may be cooling, but this is not a standalone long signal."
      : "Volatility is little changed versus the previous close; the VIX is not showing a strong change in risk pricing.";
    return NextResponse.json({
      symbol: "VIX",
      value,
      change,
      changePercent,
      regime,
      direction,
      meaning,
      dayNote,
      updatedAt: new Date().toISOString(),
      marketTime: meta?.regularMarketTime ?? null,
      source: "Yahoo Finance",
      sourceUrl: "https://www.cboe.com/tradable_products/vix/"
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "VIX data unavailable" }, { status: 502 });
  }
}
