# Spec: Asmary Live Well-Test Monitor (Employer Edition) — V1.0

## Objective
Provide a clean, zero-scroll (`100dvh`) single-screen real-time well-test monitor designed for projection on client/employer control-room monitors (`1920x1080`, `1366x768`, `2560x1440`). Connects to the exact same live Google Sheet telemetry source as the internal Asmary engineering workbench (`1jw6nDDPPaWTWYa8mt60qVxY0O7yYixpF18A8wDOTeFQ`), while exposing only stabilized client-ready production readouts, a multi-axis trend chart, window cumulative totals, and an operational events log.

## Tech Stack
- React 19, TypeScript 5.9, Vite 7, Tailwind CSS v4, Recharts 3, Lucide React, PapaParse, SheetJS (`xlsx`), Vitest 2.
- Theme: Precision Gray Engineering Workbench (`#e4e7ec` canvas, `#ffffff` surface, `#2b3440` chrome, Charcoal dark mode `#181d23`, industry phase colors: Oil `#1b7f4c`, Gas `#c83232`, Water `#1d5fa7`, Pressure `#334e68`, Temperature `#b45309`).

## Commands
- Dev: `npm run dev`
- Typecheck: `npm run typecheck`
- Test: `npm test`
- Pages Build: `npm run build:pages`
- Standalone HTML Build: `npm run build:singlefile`

## Project Structure
- `src/App.tsx` — Locked `100dvh` layout, 30s resilient auto-refresh, kiosk lock state
- `src/lib/employerConfig.ts` — Well metadata, URL query param parser, kiosk link builder, operational events store, employer-safe readout formatter
- `src/lib/{ingest,classify,units,kpi,downsample,presets,theme,exportAndFilter}.ts` — Shared verified MPFM ingestion and Flow-Weighted KPI math
- `src/components/MonitorHeader.tsx` — Slim well-header bar, live status, unit/window/theme/fullscreen/settings controls
- `src/components/ReadoutPanel.tsx` — High-contrast left tabular readout panel
- `src/components/HeroTrendChart.tsx` — Multi-axis Recharts v3 trend plot with 2 views & curve toggles
- `src/components/EventsAndSummaryStrip.tsx` — Bottom cumulative volume summary + operational events strip
- `src/components/SettingsModal.tsx` — Operator-only modal (hidden in `?lock=1` kiosk mode)

## Boundaries
- Always: Keep `100dvh` zero-scroll fit; preserve last valid data on transient network error; use Flow-Weighted WC and GOR; run `tsc --noEmit` and `vitest run` before push.
- Never: Include third-party vendor/competitor product names anywhere in UI, code, or docs; expose internal QC FAIL badges, PVT residuals, gamma closure offsets, or Venturi diagnostics on the employer display; commit secrets or credentials.

## Success Criteria
- Zero TypeScript errors (`tsc --noEmit`), 100% passing Vitest suite (`vitest run`), clean Pages build and standalone single-file HTML build.
- Live auto-connect to default telemetry sheet with graceful fallback to sample dataset if offline.
- Kiosk lock (`?lock=1`) hides operator settings cleanly for unattended wall projection.
