# GBR CRT Insight Dashboard

Build dashboard data from yearly CRT workbooks and view insights in a static dashboard.

## 1) Rebuild data

```bash
python tools/build_crt_insights.py --input "GBR-CRT-2025-V1.0-20250522-155409_awaiting submission" --output "dashboard/data/insights.json"
```

## 2) Run dashboard locally

Use any static file server from repo root:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/dashboard/`.

## Dashboard contents

- KPI cards for latest total, change vs 1990, YoY change, and dominant sector share
- Total GHG trend line chart
- Sector composition stacked chart
- Latest-year sector share bars
- Sector movers table for selected year range
- Notation diagnostics (`NO`, `NE`, `IE`, `NA`) and parser warnings
