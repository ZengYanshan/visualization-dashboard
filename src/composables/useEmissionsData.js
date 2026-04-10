import { ref, computed, onMounted } from 'vue';
import * as aggregator from '../utils/dataAggregator.js';

const emissionsData = ref(null);
const loading = ref(true);
const error = ref(null);

export function useEmissionsData() {
  const loadData = async () => {
    try {
      loading.value = true;
      const response = await fetch('/emissions-data.json');
      if (!response.ok) {
        throw new Error(`Failed to load data: ${response.status}`);
      }
      emissionsData.value = await response.json();
    } catch (e) {
      error.value = e.message;
      console.error('Error loading emissions data:', e);
    } finally {
      loading.value = false;
    }
  };

  onMounted(() => {
    loadData();
  });

  const summaryCards = computed(() => {
    if (!emissionsData.value) return null;
    return aggregator.getSummaryCards(emissionsData.value.data);
  });

  const trendData = computed(() => {
    if (!emissionsData.value) return { years: [], series: [] };
    return aggregator.getTrendData(emissionsData.value.data);
  });

  const sectorBreakdown = computed(() => {
    if (!emissionsData.value) return [];
    return aggregator.getSectorBreakdown(emissionsData.value.data);
  });

  const gasComparison = computed(() => {
    if (!emissionsData.value) return null;
    return aggregator.getGasComparison(emissionsData.value.data);
  });

  return {
    emissionsData,
    loading,
    error,
    summaryCards,
    trendData,
    sectorBreakdown,
    gasComparison
  };
}
