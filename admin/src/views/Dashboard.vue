<template>
  <div class="dashboard">
    <el-row :gutter="20" class="stats-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card available">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon size="40"><DataAnalysis /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ overview.availableSpaces || 0 }}</div>
              <div class="stat-label">空闲车位</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card occupied">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon size="40"><Van /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ overview.occupiedSpaces || 0 }}</div>
              <div class="stat-label">已停车位</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card today">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon size="40"><Tickets /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ overview.todayRecords || 0 }}</div>
              <div class="stat-label">今日停车次数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card revenue">
          <div class="stat-content">
            <div class="stat-icon">
              <el-icon size="40"><Money /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">¥{{ overview.monthlyRevenue || 0 }}</div>
              <div class="stat-label">本月收入</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="charts-row">
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>入口屏显示状态</span>
              <el-tag :type="overview.isFull ? 'danger' : 'success'" effect="dark" size="large">
                {{ overview.isFull ? '已满' : '欢迎入场' }}
              </el-tag>
            </div>
          </template>
          <div class="entry-screen">
            <div class="screen-display">
              <div class="screen-text" :class="{ full: overview.isFull }">
                {{ overview.isFull ? '已满' : `空闲 ${overview.availableSpaces || 0} 位` }}
              </div>
              <div class="screen-subtext">
                {{ new Date().toLocaleString('zh-CN') }}
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <span>实时停车车辆</span>
          </template>
          <div class="parking-list">
            <el-scrollbar height="220px">
              <el-table :data="parkingCars" size="small">
                <el-table-column prop="plateNumber" label="车牌号" width="120" />
                <el-table-column prop="entryTime" label="入场时间" width="180">
                  <template #default="{ row }">
                    {{ formatTime(row.entryTime) }}
                  </template>
                </el-table-column>
                <el-table-column prop="duration" label="停车时长">
                  <template #default="{ row }">
                    {{ calculateDuration(row.entryTime) }}
                  </template>
                </el-table-column>
                <el-table-column prop="isMonthly" label="类型" width="80">
                  <template #default="{ row }">
                    <el-tag size="small" :type="row.isMonthly ? 'warning' : 'primary'">
                      {{ row.isMonthly ? '月租' : '临时' }}
                    </el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </el-scrollbar>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="charts-row">
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <span>近7日收入趋势</span>
          </template>
          <div ref="revenueChart" style="height: 300px"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <span>24小时车位使用率分布</span>
          </template>
          <div ref="usageChart" style="height: 300px"></div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import * as echarts from 'echarts';
import { useParkingStore } from '@/stores/parking';
import socket from '@/utils/socket';
import dayjs from 'dayjs';
import { Van, Tickets, Money, DataAnalysis } from '@element-plus/icons-vue';

const parkingStore = useParkingStore();
const overview = ref({});
const parkingCars = ref([]);
const revenueChart = ref(null);
const usageChart = ref(null);
let revenueChartInstance = null;
let usageChartInstance = null;

const formatTime = (time) => dayjs(time).format('YYYY-MM-DD HH:mm:ss');

const calculateDuration = (entryTime) => {
  const minutes = dayjs().diff(dayjs(entryTime), 'minute');
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}小时${mins}分钟`;
};

const initRevenueChart = (data) => {
  if (!revenueChart.value) return;
  
  revenueChartInstance = echarts.init(revenueChart.value);
  revenueChartInstance.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.map(d => d.date)
    },
    yAxis: { type: 'value', name: '元' },
    series: [{
      name: '收入',
      type: 'line',
      smooth: true,
      data: data.map(d => d.revenue),
      areaStyle: { color: 'rgba(64, 158, 255, 0.3)' },
      lineStyle: { color: '#409EFF', width: 2 },
      itemStyle: { color: '#409EFF' }
    }]
  });
};

const initUsageChart = (data) => {
  if (!usageChart.value) return;
  
  usageChartInstance = echarts.init(usageChart.value);
  usageChartInstance.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.map(d => `${d.hour}:00`)
    },
    yAxis: { type: 'value', name: '%', max: 100 },
    series: [{
      name: '使用率',
      type: 'bar',
      data: data.map(d => d.avgUsageRate),
      itemStyle: {
        color: function(params) {
          const rate = params.data;
          if (rate >= 80) return '#F56C6C';
          if (rate >= 60) return '#E6A23C';
          return '#67C23A';
        }
      }
    }]
  });
};

const handleParkingUpdate = (data) => {
  overview.value = data;
  parkingCars.value = data.parkingCars || [];
};

const loadData = async () => {
  await parkingStore.fetchOverview();
  overview.value = parkingStore.overview;
  
  await parkingStore.fetchHeatmapData();
  const heatmapData = parkingStore.heatmapData;
  
  await parkingStore.fetchRevenueData();
  const revenueData = parkingStore.revenueData;
  
  parkingCars.value = heatmapData.parkingCars || [];
  
  if (revenueData.length > 0) {
    initRevenueChart(revenueData.slice(-7));
  }
  
  if (heatmapData.hourlyDistribution) {
    initUsageChart(heatmapData.hourlyDistribution);
  }
};

onMounted(async () => {
  socket.on('parking:update', handleParkingUpdate);
  await loadData();
  
  window.addEventListener('resize', () => {
    revenueChartInstance?.resize();
    usageChartInstance?.resize();
  });
});

onUnmounted(() => {
  socket.off('parking:update', handleParkingUpdate);
  revenueChartInstance?.dispose();
  usageChartInstance?.dispose();
});
</script>

<style scoped>
.dashboard { padding-bottom: 20px; }
.stats-cards { margin-bottom: 20px; }
.stat-card { margin-bottom: 20px; }
.stat-card .stat-content {
  display: flex;
  align-items: center;
  gap: 20px;
}
.stat-card.available .stat-icon { color: #67C23A; }
.stat-card.occupied .stat-icon { color: #F56C6C; }
.stat-card.today .stat-icon { color: #409EFF; }
.stat-card.revenue .stat-icon { color: '#E6A23C'; }
.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}
.stat-label {
  color: #909399;
  font-size: 14px;
  margin-top: 4px;
}
.charts-row { margin-bottom: 20px; }
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.entry-screen {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
}
.screen-display {
  background: #1a1a2e;
  padding: 30px 50px;
  border-radius: 8px;
  text-align: center;
  min-width: 300px;
}
.screen-text {
  font-size: 48px;
  font-weight: bold;
  color: #67C23A;
  text-shadow: 0 0 10px #67C23A;
}
.screen-text.full {
  color: #F56C6C;
  text-shadow: 0 0 10px #F56C6C;
}
.screen-subtext {
  color: #909399;
  margin-top: 10px;
  font-size: 14px;
}
</style>
