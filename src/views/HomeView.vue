<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { use } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import VChart from 'vue-echarts'
import type { EChartsOption } from 'echarts'
import { fetchOverviewStats } from '../api'
import { primaryColor, themeMode } from '../theme'
import type { OverviewStats } from '../types'

use([LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer])

const loading = ref(true)
const stats = ref<OverviewStats | null>(null)

async function loadStats() {
  loading.value = true
  try {
    stats.value = await fetchOverviewStats(7)
  } catch {
    // 网络层已统一提示错误
  } finally {
    loading.value = false
  }
}

onMounted(loadStats)

const isDark = computed(() => themeMode.value === 'dark')

const chartOption = computed<EChartsOption>(() => {
  const dark = isDark.value
  const textColor = dark ? '#cbd5e1' : '#52627a'
  const axisLine = dark ? '#3a4149' : '#e3e9f0'
  const splitLine = dark ? '#2f3741' : '#eef2f7'
  const accent = primaryColor.value

  return {
    color: [accent, '#67C23A'],
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line' },
      backgroundColor: dark ? '#262c34' : '#fff',
      borderColor: axisLine,
      textStyle: { color: textColor, fontSize: 12 },
    },
    legend: {
      data: ['工号申请', '事件单'],
      top: 0,
      right: 0,
      textStyle: { color: textColor, fontSize: 12 },
    },
    grid: {
      left: 12,
      right: 12,
      bottom: 8,
      top: 40,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: stats.value?.labels ?? [],
      axisLine: { lineStyle: { color: axisLine } },
      axisTick: { show: false },
      axisLabel: { color: textColor, fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: textColor, fontSize: 12 },
      splitLine: { lineStyle: { color: splitLine, type: 'dashed' } },
    },
    series: [
      {
        name: '工号申请',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 2 },
        areaStyle: { opacity: 0.12 },
        data: stats.value?.applications ?? [],
      },
      {
        name: '事件单',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 2 },
        areaStyle: { opacity: 0.12 },
        data: stats.value?.events ?? [],
      },
    ],
  }
})
</script>

<template>
  <div class="home-page">
    <div class="page-card welcome-card">
      <div>
        <h1 class="page-heading">欢迎使用 MatrixOASys</h1>
        <p class="page-desc">办公一体化管理</p>
      </div>
      <el-tag type="primary" effect="light" round>最近一周概览</el-tag>
    </div>

    <div class="stat-cards">
      <div class="page-card stat-card">
        <div class="stat-label">工号申请量（近 7 天）</div>
        <div class="stat-value">{{ stats?.total_applications ?? 0 }}</div>
      </div>
      <div class="page-card stat-card">
        <div class="stat-label">事件单量（近 7 天）</div>
        <div class="stat-value">{{ stats?.total_events ?? 0 }}</div>
      </div>
    </div>

    <div class="page-card chart-card">
      <div class="chart-heading">
        <h2 class="section-title">最近一周申请趋势</h2>
        <el-button size="small" :loading="loading" @click="loadStats">刷新</el-button>
      </div>
      <div v-loading="loading" class="chart-wrap">
        <v-chart :option="chartOption" autoresize />
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.welcome-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  background: linear-gradient(
    120deg,
    var(--el-color-primary-light-9, #eef5ff) 0%,
    var(--el-bg-color, #fff) 100%
  );
}

.stat-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 18px;
}

.stat-card {
  padding: 20px 24px;
}

.stat-label {
  font-size: 13px;
  color: var(--muted);
}

.stat-value {
  margin-top: 8px;
  font-size: 30px;
  font-weight: 700;
  color: var(--el-color-primary);
  line-height: 1.1;
}

.chart-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.chart-wrap {
  width: 100%;
  height: 340px;
}

@media (max-width: 768px) {
  .stat-cards {
    grid-template-columns: 1fr;
  }

  .welcome-card {
    align-items: flex-start;
    flex-direction: column;
  }

  .chart-wrap {
    height: 300px;
  }
}
</style>
