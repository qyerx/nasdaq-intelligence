import { NextResponse } from "next/server";
// Vercel Cron endpoint placeholder for scheduled ingestion.
// For true background ingestion, connect a database and persist provider responses here.
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const base = new URL("/api/news", req.url);
  const response = await fetch(base, { cache: "no-store" });
  return NextResponse.json({ status: response.ok ? "checked" : "provider_error", checked_at: new Date().toISOString() }, { status: response.ok ? 200 : 502 });
}