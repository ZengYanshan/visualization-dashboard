const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const DATA_FOLDER = 'GBR-CRT-2025-V1.0-20250522-155409_awaiting submission';

// Column indices (0-based) in Summary1 sheet
const COLS = {
  category: 1,
  co2: 2,
  ch4: 3,
  n2o: 4,
  hfcs: 5,
  pfcs: 6,
  unspecifiedHFCs: 7,
  sf6: 8,
  nf3: 9,
  nox: 10,
  co: 11,
  nmvoc: 12,
  sox: 13,
  totalGhg: 14
};

// Key categories for sector breakdown
const SECTOR_CATEGORIES = {
  'Total national emissions and removals': 'total',
  '1. Energy': 'energy',
  '2.  Industrial processes and product use': 'ippu',
  '3.  Agriculture': 'agriculture',
  '4.  Land use, land-use change and forestry  (5)': 'lulucf',
  '5.  Waste': 'waste'
};

// Gas types to track
const GAS_TYPES = ['co2', 'ch4', 'n2o', 'hfcs', 'pfcs', 'sf6', 'nf3', 'nox', 'co', 'nmvoc', 'sox', 'totalGhg'];

// Parse a value - handle "NO", "IE", "NE", "NA", "NA,NO" etc.
function parseValue(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return val;
  const str = String(val).trim();
  if (['NO', 'IE', 'NE', 'NA', 'NA,NO', 'IE,NO', 'NE,NO', 'IE,NE', 'IE,NE,NO'].includes(str)) {
    return null;
  }
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

// Extract year from filename
function extractYear(filename) {
  const match = filename.match(/GBR-CRT-2025-V1\.0-(\d{4})-/);
  return match ? parseInt(match[1], 10) : null;
}

// Read one Excel file and extract Summary1 data
function processExcelFile(filepath) {
  const workbook = XLSX.readFile(filepath);
  const sheet = workbook.Sheets['Summary1'];
  if (!sheet) {
    console.warn(`Warning: Summary1 sheet not found in ${filepath}`);
    return null;
  }

  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  // Find the row index for "Total national emissions and removals" and key sectors
  const rowMap = {};
  for (let i = 0; i < data.length; i++) {
    const category = data[i][COLS.category];
    if (category && SECTOR_CATEGORIES[category.trim()] !== undefined) {
      rowMap[SECTOR_CATEGORIES[category.trim()]] = i;
    }
  }

  // Extract data for each sector
  const result = { year: null };
  for (const [key, rowIndex] of Object.entries(rowMap)) {
    const row = data[rowIndex];
    if (!row) continue;

    const entry = {
      category: key,
      co2: parseValue(row[COLS.co2]),
      ch4: parseValue(row[COLS.ch4]),
      n2o: parseValue(row[COLS.n2o]),
      hfcs: parseValue(row[COLS.hfcs]),
      pfcs: parseValue(row[COLS.pfcs]),
      unspecifiedHFCs: parseValue(row[COLS.unspecifiedHFCs]),
      sf6: parseValue(row[COLS.sf6]),
      nf3: parseValue(row[COLS.nf3]),
      nox: parseValue(row[COLS.nox]),
      co: parseValue(row[COLS.co]),
      nmvoc: parseValue(row[COLS.nmvoc]),
      sox: parseValue(row[COLS.sox]),
      totalGhg: parseValue(row[COLS.totalGhg])
    };

    result[key] = entry;
  }

  return result;
}

// Main processing
function main() {
  console.log('Starting data preprocessing...');

  // Get all Excel files
  const files = fs.readdirSync(DATA_FOLDER).filter(f => f.endsWith('.xlsx'));
  console.log(`Found ${files.length} Excel files`);

  const yearsData = [];

  for (const file of files) {
    const year = extractYear(file);
    if (!year) {
      console.warn(`Could not extract year from: ${file}`);
      continue;
    }

    const filepath = path.join(DATA_FOLDER, file);
    const data = processExcelFile(filepath);

    if (data) {
      data.year = year;
      yearsData.push(data);
    }
  }

  // Sort by year
  yearsData.sort((a, b) => a.year - b.year);

  // Create summary statistics for each year
  const summary = {
    years: yearsData.map(d => d.year),
    data: yearsData
  };

  // Write to public folder
  const outputPath = path.join('public', 'emissions-data.json');
  fs.mkdirSync('public', { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(summary, null, 2));

  console.log(`Processed ${yearsData.length} years: ${summary.years[0]} to ${summary.years[summary.years.length - 1]}`);
  console.log(`Output written to ${outputPath}`);
}

main();
