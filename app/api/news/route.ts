import { NextResponse } from "next/server";
import { UNIVERSE } from "@/lib/universe";
import { classify } from "@/lib/sentiment";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const ticker = searchParams.get("ticker");
  const token = process.env.MARKETAUX_API_TOKEN;
  if (!token) return NextResponse.json({ error: "MARKETAUX_API_TOKEN is not configured. Add it in your hosting environment variables." }, { status: 503 });
  const selected = ticker ? UNIVERSE.filter(([s]) => s === ticker) : UNIVERSE;
  const symbols = selected.map(([s]) => s).join(",");
  const url = new URL("https://api.marketaux.com/v1/news/all");
  url.searchParams.set("symbols", symbols);
  url.searchParams.set("filter_entities", "true");
  url.searchParams.set("language", "en");
  url.searchParams.set("limit", "50");
  url.searchParams.set("api_token", token);
  try {
    // Reuse the provider response for five minutes to avoid spending API quota on repeated visits.
    const response = await fetch(url, { next: { revalidate: 300 } });
    if (!response.ok) return NextResponse.json({ error: `News provider returned ${response.status}` }, { status: 502 });
    const body = await response.json();
    const articles = (body.data || []).map((a: any) => {
      const entities = (a.entities || []).map((e: any) => e.symbol).filter(Boolean);
      const scored = classify(`${a.title || ""} ${a.description || ""}`);
      return { uuid: a.uuid, title: a.title, description: a.description, url: a.url, source: a.source, published_at: a.published_at, entities, ...scored };
    });
    return NextResponse.json({ articles, fetched_at: new Date().toISOString(), total: articles.length });
  } catch {
    return NextResponse.json({ error: "Could not reach the news provider." }, { status: 502 });
  }
}