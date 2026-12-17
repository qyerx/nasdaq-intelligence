export function classify(text: string) {
  const t = text.toLowerCase();
  const positive = ["beats estimates","raises guidance","upgrade","surge","record revenue","approval","partnership","growth","profit rises","buy rating","wins contract","expands"];
  const negative = ["misses estimates","cuts guidance","downgrade","plunge","investigation","lawsuit","recall","layoffs","weak demand","breach","fine","probe","profit falls"];
  const pos = positive.filter(x => t.includes(x)).length;
  const neg = negative.filter(x => t.includes(x)).length;
  const sentiment = pos > neg ? "Bullish" : neg > pos ? "Bearish" : "Neutral";
  const impact = Math.min(10, Math.max(1, 3 + pos * 2 + neg * 2 + (/\b(SEC|FTC|DOJ|FDA|CEO|earnings|acquisition|merger)\b/i.test(text) ? 2 : 0)));
  return { sentiment, impact };
}