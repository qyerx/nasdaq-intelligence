import { NextResponse } from "next/server";

export const revalidate = 3600;

type Observation = { date: string; value: string };
type MacroSeries = {
  id: string;
  label: string;
  unit: string;
  latest: number;
  previous: number | null;
  change: number | null;
  observationDate: string;
  previousDate: string | null;
};

const SERIES = [
  { id: "DGS2", label: "US 2Y Treasury", unit: "%" },
  { id: "DGS10", label: "US 10Y Treasury", unit: "%" },
  { id: "T10Y2Y", label: "10Y–2Y Spread", unit: "pp" },
  { id: "DTWEXBGS", label: "Broad Dollar Index", unit: "index" }
] as const;

async function getSeries(id: string, label: string, unit: string, apiKey: string): Promise<MacroSeries> {
  const params = new URLSearchParams({
    series_id: id,
    api_key: apiKey,
    file_type: "json",
    sort_order: "desc",
    limit: "10"
  });
  const response = await fetch(
    `https://api.stlouisfed.org/fred/series/observations?${params.toString()}`,
    { next: { revalidate: 3600 } }
  );
  if (!response.ok) throw new Error(`FRED ${id} returned ${response.status}`);

  const json = await response.json();
  const observations: Observation[] = (json.observations || [])
    .filter((item: Observation) => item.value !== "." && Number.isFinite(Number(item.value)))
    .slice(0, 2);

  if (!observations.length) throw new Error(`No observations available for ${id}`);

  const latest = Number(observations[0].value);
  const previous = observations[1] ? Number(observations[1].value) : null;

  return {
    id,
    label,
    unit,
    latest,
    previous,
    change: previous === null ? null : latest - previous,
    observationDate: observations[0].date,
    previousDate: observations[1]?.date ?? null
  };
}

export async function GET() {
  const apiKey = process.env.FRED_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "FRED_API_KEY is missing. Add it to the Vercel environment variables and redeploy." },
      { status: 503 }
    );
  }

  try {
    const series = await Promise.all(
      SERIES.map((item) => getSeries(item.id, item.label, item.unit, apiKey))
    );

    return NextResponse.json({
      series,
      updatedAt: new Date().toISOString(),
      source: "Federal Reserve Bank of St. Louis · FRED",
      note: "Latest official observations. Publication frequency varies by series; these are not intraday market quotes."
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "FRED data unavailable" },
      { status: 502 }
    );
  }
}
