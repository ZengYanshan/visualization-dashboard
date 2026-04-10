/**
 * Transform raw emissions data into chart-ready formats
 */

/**
 * Get summary cards data (latest year totals with % change from baseline)
 * @param {Array} data - Raw emissions data array
 * @param {number} baselineYear - Year to compare against (default 1990)
 */
export function getSummaryCards(data, baselineYear = 1990) {
  if (!data || data.length === 0) return null;

  const latestYear = data[data.length - 1];
  const baseline = data.find(d => d.year === baselineYear);

  if (!latestYear || !baseline) return null;

  const latest = latestYear.total;
  const base = baseline.total;

  const cards = [
    {
      label: 'Total GHG',
      value: latest.totalGhg,
      unit: 'kt CO2 eq.',
      change: calculateChange(base.totalGhg, latest.totalGhg)
    },
    {
      label: 'CO2',
      value: latest.co2,
      unit: 'kt',
      change: calculateChange(base.co2, latest.co2)
    },
    {
      label: 'CH4',
      value: latest.ch4,
      unit: 'kt',
      change: calculateChange(base.ch4, latest.ch4)
    },
    {
      label: 'N2O',
      value: latest.n2o,
      unit: 'kt',
      change: calculateChange(base.n2o, latest.n2o)
    },
    {
      label: 'F-Gases',
      value: sumFGases(latest),
      unit: 'kt CO2 eq.',
      change: calculateChange(sumFGases(base), sumFGases(latest))
    }
  ];

  return cards;
}

function calculateChange(oldVal, newVal) {
  if (!oldVal || !newVal) return null;
  return ((newVal - oldVal) / oldVal * 100).toFixed(1);
}

function sumFGases(data) {
  return (data.hfcs || 0) + (data.pfcs || 0) + (data.sf6 || 0) + (data.nf3 || 0);
}

/**
 * Get time series data for trend chart
 * @param {Array} data - Raw emissions data array
 */
export function getTrendData(data) {
  if (!data || data.length === 0) return { years: [], series: [] };

  const years = data.map(d => d.year);

  const series = [
    { name: 'Total GHG', data: data.map(d => d.total?.totalGhg) },
    { name: 'CO2', data: data.map(d => d.total?.co2) },
    { name: 'CH4', data: data.map(d => d.total?.ch4) },
    { name: 'N2O', data: data.map(d => d.total?.n2o) }
  ];

  return { years, series };
}

/**
 * Get sector breakdown for pie chart (latest year)
 * @param {Array} data - Raw emissions data array
 */
export function getSectorBreakdown(data) {
  if (!data || data.length === 0) return [];

  const latest = data[data.length - 1];

  const sectors = [
    { name: 'Energy', value: latest.energy?.totalGhg },
    { name: 'IPPU', value: latest.ippu?.totalGhg },
    { name: 'Agriculture', value: latest.agriculture?.totalGhg },
    { name: 'LULUCF', value: latest.lulucf?.totalGhg },
    { name: 'Waste', value: latest.waste?.totalGhg }
  ].filter(s => s.value !== null && s.value !== undefined);

  return sectors;
}

/**
 * Get 1990 vs latest comparison for bar chart
 * @param {Array} data - Raw emissions data array
 */
export function getGasComparison(data, baselineYear = 1990) {
  if (!data || data.length === 0) return null;

  const latest = data[data.length - 1];
  const baseline = data.find(d => d.year === baselineYear);

  if (!baseline) return null;

  const gasLabels = ['co2', 'ch4', 'n2o', 'hfcs', 'pfcs', 'sf6', 'nf3'];
  const gasNames = {
    co2: 'CO2',
    ch4: 'CH4',
    n2o: 'N2O',
    hfcs: 'HFCs',
    pfcs: 'PFCs',
    sf6: 'SF6',
    nf6: 'NF3'
  };

  return {
    categories: gasLabels.map(g => gasNames[g] || g.toUpperCase()),
    baseline: gasLabels.map(g => baseline.total?.[g]),
    latest: gasLabels.map(g => latest.total?.[g])
  };
}
