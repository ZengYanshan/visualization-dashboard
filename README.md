# UK Greenhouse Gas Emissions Dashboard

Interactive dashboard for visualizing UK national greenhouse gas inventory data from 1990 to 2023.

## Data Source

The dashboard analyzes data from the "GBR-CRT-2025-V1.0-20250522-155409_awaiting submission" folder, which contains 34 Excel files (one per year) following the Common Reporting Table (CRT) format specified by the UNFCCC.

## Quick Start

```bash
# Install dependencies
npm install

# Preprocess Excel data (run once when data updates)
npm run preprocess

# Start development server
npm run dev
```

Open http://localhost:5173 in your browser.

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run preprocess` | Re-process Excel files into JSON |

## Dashboard Features

- **Summary Cards** - KPI cards showing 2023 totals for Total GHG, CO2, CH4, N2O, and F-Gases with percentage change from 1990 baseline
- **Trend Chart** - Multi-line time series showing emissions trends from 1990-2023 with zoom capability
- **Sector Breakdown** - Donut chart showing 2023 emissions by sector (Energy, IPPU, Agriculture, LULUCF, Waste)
- **Gas Comparison** - Grouped bar chart comparing 1990 vs 2023 emissions by gas type

## Project Structure

```
├── GBR-CRT-2025-V1.0-20250522-155409_awaiting submission/
│   └── *.xlsx              # Source Excel files (34 years)
├── public/
│   └── emissions-data.json  # Preprocessed data cache
├── scripts/
│   └── preprocess-data.js  # Excel → JSON converter
├── src/
│   ├── App.vue              # Main dashboard layout
│   ├── components/          # Vue components
│   │   ├── DashboardLayout.vue
│   │   ├── SummaryCards.vue
│   │   ├── TrendLineChart.vue
│   │   ├── SectorPieChart.vue
│   │   └── GasComparisonBar.vue
│   ├── composables/
│   │   └── useEmissionsData.js
│   └── utils/
│       └── dataAggregator.js
├── index.html
├── vite.config.js
└── package.json
```

## Tech Stack

- Vue 3 (Composition API)
- Vite
- ECharts
- xlsx (for Excel parsing)

## Data Schema

The preprocessed `emissions-data.json` contains:

```json
{
  "years": [1990, 1991, ...2023],
  "data": [
    {
      "year": 1990,
      "total": { "co2": 605342, "ch4": 5312, "totalGhg": 813025, ... },
      "energy": { "totalGhg": 601522, ... },
      "ippu": { "totalGhg": 80149, ... },
      "agriculture": { ... },
      "lulucf": { ... },
      "waste": { ... }
    },
    ...
  ]
}
```

## Updating Data

When new Excel files are added or data changes:

1. Ensure files are in the data folder with the naming pattern `GBR-CRT-2025-V1.0-[YEAR]-20250522-155409_awaiting submission.xlsx`
2. Run `npm run preprocess` to regenerate `public/emissions-data.json`
3. Restart the dev server if running
