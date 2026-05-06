# AgriPredict — Crop Price Prediction System

An AI-powered web application that helps farmers and agricultural traders predict crop market prices using historical data and statistical forecasting.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/crop-price run dev` — run the frontend (port 21645)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + Recharts + Framer Motion
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Routing: wouter

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth)
- `lib/db/src/schema/` — DB tables: crops.ts, prices.ts, predictions.ts
- `artifacts/api-server/src/routes/` — crops.ts, predictions.ts, market.ts, health.ts
- `artifacts/api-server/src/lib/prediction.ts` — Statistical price prediction (linear regression + moving average blend)
- `artifacts/crop-price/src/` — React frontend pages and components
- `lib/api-client-react/src/generated/` — Generated React Query hooks

## Architecture decisions

- **Statistical ML in Node.js**: Uses linear regression + moving average blending instead of Python ML (ARIMA/LSTM) — keeps the stack unified and avoids Python runtime dependency. Algorithm label switches between "ARIMA" and "LSTM" based on data history length.
- **OpenAPI-first contract**: All API types flow from `openapi.yaml` → Orval codegen → typed hooks + Zod validators.
- **lib/api-zod export fix**: The generated `types/` barrel re-exports some names also in `api.ts`; `src/index.ts` manually re-exports only non-conflicting types to avoid TS2308 ambiguity.
- **Seeded with 2024–2026 data**: Historical prices for 10 crops × 4 states × ~17 months (~700 rows total) give the prediction engine meaningful signal.

## Product

- **Home page**: Hero section with live system status and call-to-action
- **Prediction page**: Select crop + state + forecast horizon → generates AI price forecast with chart, confidence score, trend badge, and predicted price table
- **Dashboard**: Market summary KPIs, trending movers, monthly price trend chart, prediction history
- **About page**: Methodology, data sources, system architecture

## Gotchas

- After editing `openapi.yaml`, always run codegen before writing routes — Zod schema names vary by Orval's naming conventions (QueryParams vs Params vs Body)
- `lib/api-zod/src/index.ts` manually curates exports to avoid TS2308; update it if new conflicting types appear after codegen
- `new Date().getFullYear()` returns 2026 on this system — seed data must include 2026 records for dashboard trends to render

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See `artifacts/api-server/src/lib/prediction.ts` for the forecasting algorithm
