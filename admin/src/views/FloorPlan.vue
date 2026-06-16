<template>
  <div class="floor-plan">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>楼层平面图</span>
          <div class="header-actions">
            <el-select v-model="selectedParkingLot" @change="loadFloors" placeholder="选择停车场" style="width: 200px; margin-right: 10px">
              <el-option v-for="lot in parkingLots" :key="lot.id" :label="lot.name" :value="lot.id" />
            </el-select>
            <el-tabs v-model="selectedFloor" type="card" @tab-change="handleFloorChange">
              <el-tab-pane v-for="floor in floors" :key="floor.id" :label="floor.name" :name="floor.id" />
            </el-tabs>
          </div>
        </div>
      </template>
      
      <div class="floor-container">
        <div class="legend">
          <div class="legend-item">
            <span class="legend-color available"></span>
            <span>空闲</span>
          </div>
          <div class="legend-item">
            <span class="legend-color occupied"></span>
            <span>已停</span>
          </div>
          <div class="legend-item">
            <span class="legend-color booked"></span>
            <span>已预订</span>
          </div>
          <div class="legend-item">
            <span class="legend-color disabled"></span>
            <span>无障碍</span>
          </div>
          <div class="legend-item">
            <span class="legend-color vip"></span>
            <span>VIP</span>
          </div>
          <div class="legend-item">
            <span class="legend-color charging"></span>
            <span>充电</span>
          </div>
        </div>
        
        <div class="plan-canvas" ref="planCanvas">
          <svg :width="canvasWidth" :height="canvasHeight" class="parking-svg">
            <rect x="0" y="0" :width="canvasWidth" :height="canvasHeight" fill="#f5f5f5" />
            
            <g v-for="space in spaces" :key="space.id" @click="handleSpaceClick(space)">
              <rect
                :x="space.positionX"
                :y="space.positionY"
                :width="space.width"
                :height="space.height"
                :fill="getSpaceColor(space)"
                stroke="#333"
                stroke-width="2"
                rx="4"
                class="space-rect"
                :class="{ selected: selectedSpace?.id === space.id }"
              />
              <text
                :x="space.positionX + space.width / 2"
                :y="space.positionY + space.height / 2 + 4"
                text-anchor="middle"
                font-size="12"
                fill="#fff"
                class="space-text"
              >
                {{ space.spaceNumber.split('-')[1] }}
              </text>
            </g>
          </svg>
        </div>
        
        <div v-if="selectedSpace" class="space-detail">
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="车位编号">
              {{ selectedSpace.spaceNumber }}
            </el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag :type="getStatusType(selectedSpace.status)">{{ getStatusText(selectedSpace.status) }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="类型">
              {{ getTypeText(selectedSpace.type) }}
            </el-descriptions-item>
            <el-descriptions-item label="传感器">
              {{ selectedSpace.sensorType === 'loop' ? '地感线圈' : '摄像头' }}
            </el-descriptions-item>
            <el-descriptions-item label="最后更新">
              {{ selectedSpace.lastSensorUpdate ? formatTime(selectedSpace.lastSensorUpdate) : '-' }}
            </el-descriptions-item>
          </el-descriptions>
          <div class="detail-actions">
            <el-button type="primary" size="small" @click="editSpace">编辑</el-button>
          </div>
        </div>
      </div>
    </el-card>
    
    <el-dialog v-model="editDialogVisible" title="编辑车位" width="400px">
      <el-form :model="spaceForm" label-width="80px">
        <el-form-item label="车位编号">
          <el-input v-model="spaceForm.spaceNumber" />
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="spaceForm.type">
            <el-option label="普通车位" value="normal" />
            <el-option label="无障碍车位" value="disabled" />
            <el-option label="VIP车位" value="vip" />
            <el-option label="充电车位" value="charging" />
          </el-select>
        </el-form-item>
        <el-form-item label="传感器">
          <el-select v-model="spaceForm.sensorType">
            <el-option label="地感线圈" value="loop" />
            <el-option label="摄像头" value="camera" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="spaceForm.status">
            <el-option label="空闲" value="available" />
            <el-option label="已停车" value="occupied" />
            <el-option label="已预订" value="booked" />
            <el-option label="维护中" value="maintenance" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveSpace">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed, onUnmounted } from 'vue';
import { ElMessage } from 'element-plus';
import { useParkingStore } from '@/stores/parking';
import socket from '@/utils/socket';
import dayjs from 'dayjs';

const parkingStore = useParkingStore();
const parkingLots = ref([]);
const floors = ref([]);
const selectedParkingLot = ref(null);
const selectedFloor = ref(null);
const spaces = ref([]);
const selectedSpace = ref(null);
const editDialogVisible = ref(false);
const spaceForm = reactive({});

const canvasWidth = 800;
const canvasHeight = 600;

const formatTime = (time) => dayjs(time).format('YYYY-MM-DD HH:mm:ss');

const getSpaceColor = (space) => {
  if (space.status === 'occupied') return '#F56C6C';
  if (space.status === 'booked') return '#E6A23C';
  if (space.status === 'maintenance') return '#909399';
  if (space.type === 'disabled') return '#9C27B0';
  if (space.type === 'vip') return '#FFD700';
  if (space.type === 'charging') return '#2196F3';
  return '#67C23A';
};

const getStatusType = (status) => {
  const types = {
    available: 'success',
    occupied: 'danger',
    booked: 'warning',
    maintenance: 'info'
  };
  return types[status] || 'info';
};

const getStatusText = (status) => {
  const texts = {
    available: '空闲',
    occupied: '已停车',
    booked: '已预订',
    maintenance: '维护中'
  };
  return texts[status] || status;
};

const getTypeText = (type) => {
  const texts = {
    normal: '普通车位',
    disabled: '无障碍车位',
    vip: 'VIP车位',
    charging: '充电车位'
  };
  return texts[type] || type;
};

const handleSpaceClick = (space) => {
  selectedSpace.value = space;
};

const editSpace = () => {
  Object.assign(spaceForm, selectedSpace.value);
  editDialogVisible.value = true;
};

const saveSpace = async () => {
  try {
    await parkingStore.updateSpace(spaceForm.id, spaceForm);
    ElMessage.success('保存成功');
    editDialogVisible.value = false;
    await loadSpaces();
  } catch (err) {
    ElMessage.error('保存失败');
  }
};

const loadFloors = async () => {
  if (!selectedParkingLot.value) return;
  await parkingStore.fetchFloors(selectedParkingLot.value);
  floors.value = parkingStore.floors;
  if (floors.value.length > 0) {
    selectedFloor.value = floors.value[0].id;
    await loadSpaces();
  }
};

const loadSpaces = async () => {
  const floor = floors.value.find(f => f.id === selectedFloor.value);
  if (floor) {
    spaces.value = floor.ParkingSpaces || [];
  }
};

const handleFloorChange = async () => {
  await loadSpaces();
};

const handleParkingUpdate = (data) => {
  spaces.value = data.spaces.filter(s => s.floorId === selectedFloor.value);
};

onMounted(async () => {
  await parkingStore.fetchParkingLots();
  parkingLots.value = parkingStore.parkingLots;
  if (parkingLots.value.length > 0) {
    selectedParkingLot.value = parkingLots.value[0].id;
    await loadFloors();
  }
  socket.on('parking:update', handleParkingUpdate);
});

onUnmounted(() => {
  socket.off('parking:update', handleParkingUpdate);
});
</script>

<style scoped>
.floor-plan { padding-bottom: 20px; }
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.floor-container {
  display: flex;
  gap: 20px;
  position: relative;
}
.legend {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 15px;
  background: #fafafa;
  border-radius: 8px;
  min-width: 120px;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.legend-color {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  border: 1px solid #333;
}
.legend-color.available { background: #67C23A; }
.legend-color.occupied { background: #F56C6C; }
.legend-color.booked { background: #E6A23C; }
.legend-color.disabled { background: #9C27B0; }
.legend-color.vip { background: #FFD700; }
.legend-color.charging { background: #2196F3; }
.plan-canvas {
  flex: 1;
  overflow: auto;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 20px;
}
.parking-svg { display: block; }
.space-rect {
  cursor: pointer;
  transition: all 0.2s;
}
.space-rect:hover {
  filter: brightness(1.1);
  stroke-width: 3;
}
.space-rect.selected {
  stroke: #409EFF;
  stroke-width: 4;
  filter: brightness(1.1);
}
.space-detail {
  width: 280px;
  padding: 15px;
  background: #fafafa;
  border-radius: 8px;
}
.detail-actions {
  margin-top: 15px;
  text-align: right;
}
</style>
