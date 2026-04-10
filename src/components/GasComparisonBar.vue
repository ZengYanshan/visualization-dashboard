<template>
  <div class="chart-container">
    <div class="chart-title">1990 vs 2023 Gas Emissions Comparison</div>
    <div ref="chartRef" class="chart"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import * as echarts from 'echarts';

const props = defineProps({
  data: {
    type: Object,
    default: null
  }
});

const chartRef = ref(null);
let chart = null;

function initChart() {
  if (!chartRef.value || !props.data) return;

  if (chart) {
    chart.dispose();
  }

  chart = echarts.init(chartRef.value);

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#1a2332',
      borderColor: '#2d3748',
      textStyle: { color: '#e7e9ea' },
      axisPointer: { type: 'shadow' },
      formatter: function(params) {
        let result = params[0].axisValue + '<br/>';
        params.forEach(p => {
          if (p.value !== null && p.value !== undefined) {
            result += p.marker + p.seriesName + ': ' + Number(p.value).toLocaleString() + ' kt<br/>';
          }
        });
        return result;
      }
    },
    legend: {
      data: ['1990', '2023'],
      top: 10,
      textStyle: { color: '#a0aec0' }
    },
    grid: {
      left: 60,
      right: 30,
      top: 60,
      bottom: 30
    },
    xAxis: {
      type: 'category',
      data: props.data.categories,
      axisLine: { lineStyle: { color: '#2d3748' } },
      axisLabel: { color: '#a0aec0' }
    },
    yAxis: {
      type: 'value',
      name: 'kt CO2 eq.',
      nameTextStyle: { color: '#a0aec0' },
      axisLine: { lineStyle: { color: '#2d3748' } },
      axisLabel: { color: '#a0aec0', formatter: v => (v / 1000).toFixed(0) + 'k' },
      splitLine: { lineStyle: { color: '#2d3748' } }
    },
    series: [
      {
        name: '1990',
        type: 'bar',
        data: props.data.baseline,
        itemStyle: { color: '#5abcf5', borderRadius: [4, 4, 0, 0] }
      },
      {
        name: '2023',
        type: 'bar',
        data: props.data.latest,
        itemStyle: { color: '#f6bd20', borderRadius: [4, 4, 0, 0] }
      }
    ]
  };

  chart.setOption(option);
}

onMounted(() => {
  initChart();
  window.addEventListener('resize', () => chart?.resize());
});

watch(() => props.data, () => {
  initChart();
}, { deep: true });
</script>

<style scoped>
.chart-container {
  background: #1a2332;
  border-radius: 12px;
  padding: 20px;
  border: 1px solid #2d3748;
  margin-bottom: 24px;
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: #e7e9ea;
  margin-bottom: 16px;
}

.chart {
  width: 100%;
  height: 350px;
}
</style>
