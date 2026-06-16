<template>
  <div class="income-stats">
    <el-card shadow="hover" class="filter-card">
      <div class="filter-row">
        <div class="filter-item">
          <span class="label">日期范围：</span>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 280px"
            @change="loadData"
          />
        </div>
        <div class="filter-item">
          <span class="label">统计类型：</span>
          <el-radio-group v-model="statsType" @change="loadData">
            <el-radio-button value="day">按日</el-radio-button>
            <el-radio-button value="month">按月</el-radio-button>
            <el-radio-button value="hour">按小时</el-radio-button>
          </el-radio-group>
        </div>
        <div class="filter-item stats-summary">
          <div class="summary-item">
            <span class="summary-label">总收入</span>
            <span class="summary-value">¥{{ totalRevenue.toFixed(2) }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">订单数</span>
            <span class="summary-value">{{ totalCount }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">平均单价</span>
            <span class="summary-value">¥{{ avgPrice.toFixed(2) }}</span>
          </div>
        </div>
      </div>
    </el-card>

    <el-row :gutter="20">
      <el-col :span="24">
        <el-card shadow="hover">
          <template #header>
            <span>收入趋势图</span>
          </template>
          <div ref="chartRef" style="height: 350px"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="hover" style="margin-top: 20px">
      <template #header>
        <span>详细数据</span>
      </template>
      <el-table :data="tableData" border v-loading="loading">
        <el-table-column prop="date" label="日期/时间" width="200" />
        <el-table-column prop="count" label="订单数" width="150">
          <template #default="{ row }">
            {{ row.count || 0 }}
          </template>
        </el-table-column>
        <el-table-column prop="revenue" label="收入(元)" width="150">
          <template #default="{ row }">
            {{ row.revenue?.toFixed(2) || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column label="占比" width="150">
          <template #default="{ row }">
            <el-progress
              :percentage="getPercentage(row.revenue)"
              :show-text="false"
              style="width: 100px"
            />
            <span style="margin-left: 8px">{{ getPercentage(row.revenue) }}%</span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useParkingStore } from '@/stores/parking'
import dayjs from 'dayjs'

const parkingStore = useParkingStore()
const loading = ref(false)
const chartRef = ref(null)
let chartInstance = null

const statsType = ref('day')
const dateRange = ref([
  dayjs().subtract(7, 'day').format('YYYY-MM-DD'),
  dayjs().format('YYYY-MM-DD')
])
const tableData = ref([])

const totalRevenue = computed(() => {
  return tableData.value.reduce((sum, item) => sum + (item.revenue || 0), 0)
})

const totalCount = computed(() => {
  return tableData.value.reduce((sum, item) => sum + (item.count || 0), 0)
})

const avgPrice = computed(() => {
  return totalCount.value > 0 ? totalRevenue.value / totalCount.value : 0
})

const getPercentage = (revenue) => {
  if (totalRevenue.value === 0) return 0
  return ((revenue || 0) / totalRevenue.value * 100).toFixed(1)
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

  const xAxisData = tableData.value.map(item => item.date)
  const revenueData = tableData.value.map(item => item.revenue || 0)
  const countData = tableData.value.map(item => item.count || 0)

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      },
      formatter: (params) => {
        let result = `${params[0].axisValue}<br/>`
        params.forEach(param => {
          const unit = param.seriesName === '收入' ? '元' : '单'
          result += `${param.marker} ${param.seriesName}: ${param.value}${unit}<br/>`
        })
        return result
      }
    },
    legend: {
      data: ['收入', '订单数'],
      top: 0
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: xAxisData,
      axisLabel: {
        rotate: statsType.value === 'hour' ? 45 : 0,
        interval: 0
      }
    },
    yAxis: [
      {
        type: 'value',
        name: '收入(元)',
        position: 'left',
        axisLabel: {
          formatter: '{value}'
        }
      },
      {
        type: 'value',
        name: '订单数',
        position: 'right',
        axisLabel: {
          formatter: '{value}'
        }
      }
    ],
    series: [
      {
        name: '收入',
        type: 'bar',
        yAxisIndex: 0,
        data: revenueData,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#409EFF' },
            { offset: 1, color: '#66b1ff' }
          ]),
          borderRadius: [4, 4, 0, 0]
        },
        barWidth: '40%'
      },
      {
        name: '订单数',
        type: 'line',
        yAxisIndex: 1,
        data: countData,
        smooth: true,
        lineStyle: {
          color: '#67C23A',
          width: 2
        },
        itemStyle: {
          color: '#67C23A'
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(103, 194, 58, 0.3)' },
            { offset: 1, color: 'rgba(103, 194, 58, 0.05)' }
          ])
        }
      }
    ]
  }

  chartInstance.setOption(option)
}

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      type: statsType.value
    }
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await parkingStore.fetchStats('revenue', params)
    tableData.value = res || []
    await nextTick()
    updateChart()
  } finally {
    loading.value = false
  }
}

const handleResize = () => {
  chartInstance?.resize()
}

onMounted(() => {
  initChart()
  loadData()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})

watch(statsType, () => {
  nextTick(() => {
    updateChart()
  })
})
</script>

<style scoped>
.income-stats { padding-bottom: 20px; }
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
.stats-summary {
  margin-left: auto;
  display: flex;
  gap: 30px;
}
.summary-item {
  text-align: center;
}
.summary-label {
  display: block;
  color: #909399;
  font-size: 13px;
  margin-bottom: 4px;
}
.summary-value {
  display: block;
  font-size: 20px;
  font-weight: bold;
  color: #409EFF;
}
</style>
