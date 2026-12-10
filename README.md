# Asmary Field Services — Live Well-Test Monitor (Employer Edition)

A clean, zero-scroll (`100dvh`) single-screen real-time well-test monitor designed for wall monitors and client control rooms. Connects directly to the same live Google Sheet telemetry pipeline as the internal Asmary engineering workbench while displaying only stabilized, client-ready production readouts, a multi-axis trend chart, cumulative window totals, and an operational events log.

## Live Monitor
- **GitHub Pages:** https://amirrezadlv.github.io/mpfm-dashboard-employer/
- **Kiosk Lock Mode:** Append `?lock=1&field=South%20Pars&well=SPD1-09&choke=56/64` (or use **Settings → Copy Locked Kiosk Link**) to hide operator controls for unattended projection.

## Features
- **Zero-Scroll `100dvh` Wall-Monitor Layout** (`1920×1080`, `1366×768`, `2560×1440`) with Light Precision Gray and Control-Room Charcoal themes + Fullscreen (`F11`) toggle.
- **High-Contrast Live Readouts:** Choke Size, Wellhead/Line Pressure & Temperature, Net Oil, Gas, Water, Flow-Weighted Water Cut / BS&W, Flow-Weighted GOR, and optional GVF.
- **Dual-Tab Multi-Axis Trend Chart:** `Plot 1 · Rates & Pressure` and `Plot 2 · Pressure, Temp & Water Cut` with 3 independent color-coded Y-axes and clickable curve toggles.
- **Resilient 30s Live Polling:** Auto-connects to the live telemetry Google Sheet and preserves the last valid display during transient offshore network hiccups.
- **Window Cumulative Summary & Operational Events Log:** Tracks cumulative Oil, Gas, and Water alongside choke changes and sampling notes.

## Development
```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build:pages
```
