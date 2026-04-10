<template>
  <div class="chart-container">
    <div class="chart-title">2023 Sector Breakdown</div>
    <div ref="chartRef" class="chart"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import * as echarts from 'echarts';

const props = defineProps({
  data: {
    type: Array,
    default: () => []
  }
});

const chartRef = ref(null);
let chart = null;

const colors = ['#f6bd20', '#5abcf5', '#5af5a0', '#f65a5a', '#c45af6'];

function initChart() {
  if (!chartRef.value || !props.data || props.data.length === 0) return;

  if (chart) {
    chart.dispose();
  }

  chart = echarts.init(chartRef.value);

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: '#1a2332',
      borderColor: '#2d3748',
      textStyle: { color: '#e7e9ea' },
      formatter: '{b}: {c} kt ({d}%)'
    },
    legend: {
      orient: 'vertical',
      right: 20,
      top: 'center',
      textStyle: { color: '#a0aec0' }
    },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      center: ['40%', '50%'],
      avoidLabelOverlap: true,
      itemStyle: {
        borderRadius: 4,
        borderColor: '#1a2332',
        borderWidth: 2
      },
      label: {
        show: false
      },
      emphasis: {
        label: {
          show: true,
          fontSize: 14,
          fontWeight: 'bold',
          color: '#e7e9ea'
        },
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      },
      data: props.data.map((item, i) => ({
        name: item.name,
        value: item.value ? item.value.toFixed(0) : 0,
        itemStyle: { color: colors[i % colors.length] }
      }))
    }]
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
