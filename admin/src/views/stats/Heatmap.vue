<template>
  <div class="heatmap-stats">
    <el-card shadow="hover" class="filter-card">
      <div class="filter-row">
        <div class="filter-item">
          <span class="label">选择楼层：</span>
          <el-select
            v-model="selectedFloor"
            placeholder="请选择楼层"
            style="width: 150px"
            @change="loadData"
          >
            <el-option
              v-for="floor in floors"
              :key="floor.id"
              :label="floor.name"
              :value="floor.id"
            />
          </el-select>
        </div>
        <div class="filter-item">
          <span class="label">选择日期：</span>
          <el-date-picker
            v-model="selectedDate"
            type="date"
            value-format="YYYY-MM-DD"
            style="width: 180px"
            @change="loadData"
          />
        </div>
        <div class="legend">
          <div class="legend-item">
            <span class="legend-color" style="background: #67C23A"></span>
            <span>0-40%</span>
          </div>
          <div class="legend-item">
            <span class="legend-color" style="background: #E6A23C"></span>
            <span>40-70%</span>
          </div>
          <div class="legend-item">
            <span class="legend-color" style="background: #F56C6C"></span>
            <span>70-100%</span>
          </div>
        </div>
      </div>
    </el-card>

    <el-row :gutter="20">
      <el-col :span="16">
        <el-card shadow="hover">
          <template #header>
            <span>车位使用率平面图</span>
          </template>
          <div class="heatmap-container">
            <div class="plan-canvas" v-loading="loading">
              <svg :width="canvasWidth" :height="canvasHeight" class="parking-svg">
                <rect x="0" y="0" :width="canvasWidth" :height="canvasHeight" fill="#f5f5f5" />
                <g v-for="space in heatmapData" :key="space.spaceId">
                  <rect
                    :x="space.positionX"
                    :y="space.positionY"
                    :width="space.width"
                    :height="space.height"
                    :fill="getUsageColor(space.usageRate)"
                    stroke="#333"
                    stroke-width="2"
                    rx="4"
                    class="space-rect"
                  />
                  <text
                    :x="space.positionX + space.width / 2"
                    :y="space.positionY + space.height / 2 + 4"
                    text-anchor="middle"
                    font-size="11"
                    fill="#fff"
                    class="space-text"
                  >
                    {{ space.spaceNumber.split('-')[1] }}
                  </text>
                  <text
                    :x="space.positionX + space.width / 2"
                    :y="space.positionY + space.height - 6"
                    text-anchor="middle"
                    font-size="9"
                    fill="#fff"
                    class="space-text"
                  >
                    {{ space.usageRate }}%
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover" style="margin-bottom: 20px">
          <template #header>
            <span>车位使用率排行榜</span>
          </template>
          <div class="ranking-container">
            <el-scrollbar height="300px">
              <div
                v-for="(space, index) in topSpaces"
                :key="space.spaceId"
                class="ranking-item"
              >
                <div class="ranking-number" :class="getTopClass(index)">
                  {{ index + 1 }}
                </div>
                <div class="ranking-info">
                  <div class="ranking-name">{{ space.spaceNumber }}</div>
                  <el-progress
                    :percentage="space.usageRate"
                    :color="getUsageColor(space.usageRate)"
                    :show-text="false"
                    style="width: 120px"
                  />
                </div>
                <div class="ranking-value">{{ space.usageRate }}%</div>
              </div>
            </el-scrollbar>
          </div>
        </el-card>
        <el-card shadow="hover">
          <template #header>
            <span>统计概览</span>
          </template>
          <div class="overview-stats">
            <div class="stat-item">
              <div class="stat-value">{{ avgUsageRate }}%</div>
              <div class="stat-label">平均使用率</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ totalSpaces }}</div>
              <div class="stat-label">总车位</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">{{ highUsageCount }}</div>
              <div class="stat-label">高使用率(>70%)</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="hover" style="margin-top: 20px">
      <template #header>
        <span>24小时使用率趋势</span>
      </template>
      <div ref="chartRef" style="height: 300px"></div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useParkingStore } from '@/stores/parking'
import dayjs from 'dayjs'

const parkingStore = useParkingStore()
const loading = ref(false)
const chartRef = ref(null)
let chartInstance = null

const floors = ref([])
const selectedFloor = ref(null)
const selectedDate = ref(dayjs().format('YYYY-MM-DD'))
const heatmapData = ref([])
const hourlyData = ref([])

const canvasWidth = 800
const canvasHeight = 600

const topSpaces = computed(() => {
  return [...heatmapData.value]
    .sort((a, b) => b.usageRate - a.usageRate)
    .slice(0, 10)
})

const avgUsageRate = computed(() => {
  if (heatmapData.value.length === 0) return '0.0'
  const sum = heatmapData.value.reduce((acc, item) => acc + item.usageRate, 0)
  return (sum / heatmapData.value.length).toFixed(1)
})

const totalSpaces = computed(() => heatmapData.value.length)

const highUsageCount = computed(() => {
  return heatmapData.value.filter(item => item.usageRate >= 70).length
})

const getUsageColor = (rate) => {
  if (rate >= 70) return '#F56C6C'
  if (rate >= 40) return '#E6A23C'
  return '#67C23A'
}

const getTopClass = (index) => {
  if (index === 0) return 'top-1'
  if (index === 1) return 'top-2'
  if (index === 2) return 'top-3'
  return ''
}

const initChart = () => {
  if (!chartRef.value) return
  
  if (chartInstance) {
    chartInstance.dispose()
  }
  
  chartInstance = echarts.init(chartRef.value)
  updateChart()
}

const updateChart = () => {
  if (!chartInstance) return

  const xAxisData = hourlyData.value.map(item => `${item.hour}:00`)
  const usageData = hourlyData.value.map(item => item.avgUsageRate || 0)

  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        return `${params[0].axisValue}<br/>使用率: ${params[0].value}%`
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      boundaryGap: false
    },
    yAxis: {
      type: 'value',
      name: '使用率(%)',
      max: 100,
      axisLabel: {
        formatter: '{value}%'
      }
    },
    series: [{
      name: '使用率',
      type: 'line',
      smooth: true,
      data: usageData,
      lineStyle: {
        color: '#409EFF',
        width: 2
      },
      itemStyle: {
        color: '#409EFF'
      },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(64, 158, 255, 0.4)' },
          { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
        ])
      }
    }]
  }

  chartInstance.setOption(option)
}

const loadData = async () => {
  if (!selectedFloor.value) return
  
  loading.value = true
  try {
    const params = {
      floorId: selectedFloor.value,
      date: selectedDate.value
    }
    const res = await parkingStore.fetchStats('heatmap', params)
    heatmapData.value = res.spaces || []
    hourlyData.value = res.hourlyDistribution || []
    await nextTick()
    updateChart()
  } finally {
    loading.value = false
  }
}

const handleResize = () => {
  chartInstance?.resize()
}

onMounted(async () => {
  await parkingStore.fetchFloors()
  floors.value = parkingStore.floors
  if (floors.value.length > 0) {
    selectedFloor.value = floors.value[0].id
    await loadData()
  }
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})
</script>

<style scoped>
.heatmap-stats { padding-bottom: 20px; }
.filter-card { margin-bottom: 20px; }
.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
}
.filter-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.filter-item .label {
  color: #606266;
  font-size: 14px;
  white-space: nowrap;
}
.legend {
  display: flex;
  gap: 20px;
  margin-left: auto;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.legend-color {
  width: 20px;
  height: 16px;
  border-radius: 3px;
}
.heatmap-container {
  display: flex;
  justify-content: center;
}
.plan-canvas {
  overflow: auto;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 20px;
}
.parking-svg { display: block; }
.space-rect {
  transition: all 0.2s;
}
.space-rect:hover {
  filter: brightness(1.1);
  stroke-width: 3;
}
.ranking-container {
  max-height: 300px;
}
.ranking-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
}
.ranking-item:last-child {
  border-bottom: none;
}
.ranking-number {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #909399;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
  flex-shrink: 0;
}
.ranking-number.top-1 { background: #F56C6C; }
.ranking-number.top-2 { background: #E6A23C; }
.ranking-number.top-3 { background: #67C23A; }
.ranking-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ranking-name {
  font-size: 13px;
  color: #303133;
}
.ranking-value {
  font-size: 14px;
  font-weight: bold;
  color: #409EFF;
  min-width: 50px;
  text-align: right;
}
.overview-stats {
  display: flex;
  justify-content: space-around;
  padding: 10px 0;
}
.stat-item {
  text-align: center;
}
.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #409EFF;
}
.stat-label {
  font-size: 13px;
  color: #909399;
  margin-top: 4px;
}
</style>
