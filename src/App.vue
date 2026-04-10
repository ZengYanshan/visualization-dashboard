<template>
  <DashboardLayout>
    <header class="dashboard-header">
      <h1>UK Greenhouse Gas Emissions Dashboard</h1>
      <p class="subtitle">Analysis of national GHG inventory data (1990-2023)</p>
    </header>

    <div v-if="loading" class="loading">
      <div class="loading-spinner"></div>
      <p>Loading emissions data...</p>
    </div>

    <div v-else-if="error" class="error">
      <p>Error: {{ error }}</p>
    </div>

    <template v-else>
      <SummaryCards :cards="summaryCards" />

      <div class="charts-grid">
        <div class="chart-full">
          <TrendLineChart :data="trendData" />
        </div>
        <div class="chart-half">
          <SectorPieChart :data="sectorBreakdown" />
        </div>
        <div class="chart-half">
          <GasComparisonBar :data="gasComparison" />
        </div>
      </div>
    </template>
  </DashboardLayout>
</template>

<script setup>
import DashboardLayout from './components/DashboardLayout.vue';
import SummaryCards from './components/SummaryCards.vue';
import TrendLineChart from './components/TrendLineChart.vue';
import SectorPieChart from './components/SectorPieChart.vue';
import GasComparisonBar from './components/GasComparisonBar.vue';
import { useEmissionsData } from './composables/useEmissionsData.js';

const { loading, error, summaryCards, trendData, sectorBreakdown, gasComparison } = useEmissionsData();
</script>

<style scoped>
.dashboard-header {
  margin-bottom: 32px;
}

.dashboard-header h1 {
  font-size: 28px;
  font-weight: 700;
  color: #e7e9ea;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 14px;
  color: #718096;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px;
  color: #718096;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #2d3748;
  border-top-color: #5abcf5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error {
  color: #f56565;
  text-align: center;
  padding: 40px;
}

.charts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.chart-full {
  grid-column: 1 / -1;
}

.chart-half {
  grid-column: span 1;
}

@media (max-width: 900px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }

  .chart-half {
    grid-column: span 1;
  }
}
</style>
