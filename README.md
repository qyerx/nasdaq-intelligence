# Nasdaq Intelligence

A mobile-friendly Nasdaq-100 news dashboard.

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env.local`.
3. Add your Marketaux API token as `MARKETAUX_API_TOKEN`.
4. Run `npm install` then `npm run dev`.
5. Open http://localhost:3000.

## Deploy
Import this repository into Vercel. Add `MARKETAUX_API_TOKEN` as an environment variable and deploy.

## Important
- The dashboard refreshes its visible feed every 60 seconds while open.
- `/api/cron` is only a protected check endpoint. This starter does **not** persist news in a database or guarantee background ingestion while nobody has the site open.
- Sentiment and impact scores are simple keyword heuristics, not an AI model and not trading signals.
- The constituent list is a starter universe and should be checked against the current official Nasdaq-100 roster before relying on completeness.
- Never commit API keys. Use hosting environment variables.
