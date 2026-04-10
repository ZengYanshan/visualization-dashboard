<template>
  <div class="summary-cards">
    <div v-for="card in cards" :key="card.label" class="card">
      <div class="card-label">{{ card.label }}</div>
      <div class="card-value">{{ formatNumber(card.value) }}</div>
      <div class="card-unit">{{ card.unit }}</div>
      <div class="card-change" :class="getChangeClass(card.change)">
        {{ formatChange(card.change) }}
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  cards: {
    type: Array,
    default: () => []
  }
});

function formatNumber(value) {
  if (value === null || value === undefined) return 'N/A';
  return value.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

function formatChange(change) {
  if (change === null || change === undefined) return '';
  const sign = change >= 0 ? '+' : '';
  return `${sign}${change}% from 1990`;
}

function getChangeClass(change) {
  if (change === null || change === undefined) return '';
  return change < 0 ? 'positive' : 'negative';
}
</script>

<style scoped>
.summary-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

.card {
  background: #1a2332;
  border-radius: 12px;
  padding: 20px;
  border: 1px solid #2d3748;
}

.card-label {
  font-size: 12px;
  color: #718096;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 8px;
}

.card-value {
  font-size: 28px;
  font-weight: 600;
  color: #e7e9ea;
  margin-bottom: 4px;
}

.card-unit {
  font-size: 12px;
  color: #718096;
  margin-bottom: 8px;
}

.card-change {
  font-size: 13px;
  font-weight: 500;
}

.card-change.positive {
  color: #48bb78;
}

.card-change.negative {
  color: #f56565;
}
</style>
