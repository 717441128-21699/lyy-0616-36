<template>
  <div class="spaces-management">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>车位管理</span>
          <div class="header-actions">
            <el-select v-model="filters.floorId" placeholder="选择楼层" style="width: 150px; margin-right: 10px">
              <el-option v-for="floor in floors" :key="floor.id" :label="floor.name" :value="floor.id" />
            </el-select>
            <el-select v-model="filters.status" placeholder="状态" style="width: 120px; margin-right: 10px" clearable>
              <el-option label="空闲" value="available" />
              <el-option label="已停车" value="occupied" />
              <el-option label="已预订" value="booked" />
              <el-option label="维护中" value="maintenance" />
            </el-select>
            <el-button type="primary" @click="addSpace">
              <el-icon><Plus /></el-icon>
              添加车位
            </el-button>
            <el-button type="success" @click="batchAdd">
              <el-icon><DocumentAdd /></el-icon>
              批量添加
            </el-button>
          </div>
        </div>
      </template>
      
      <el-table :data="spaces" v-loading="loading" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="spaceNumber" label="车位编号" width="140" />
        <el-table-column prop="floorId" label="楼层" width="100">
          <template #default="{ row }">
            {{ getFloorName(row.floorId) }}
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="getTypeTag(row.type)">
              {{ getTypeText(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sensorType" label="传感器" width="100">
          <template #default="{ row }">
            {{ row.sensorType === 'loop' ? '地感线圈' : '摄像头' }}
          </template>
        </el-table-column>
        <el-table-column prop="lastSensorUpdate" label="最后更新" width="180">
          <template #default="{ row }">
            {{ row.lastSensorUpdate ? formatTime(row.lastSensorUpdate) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click="editSpace(row)">编辑</el-button>
            <el-button type="danger" size="small" link @click="deleteSpace(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :total="pagination.total"
        :page-sizes="[20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        style="margin-top: 20px; justify-content: flex-end; display: flex"
      />
    </el-card>
    
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑车位' : '添加车位'" width="500px">
      <el-form :model="spaceForm" :rules="formRules" ref="formRef" label-width="100px">
        <el-form-item label="楼层" prop="floorId">
          <el-select v-model="spaceForm.floorId" style="width: 100%">
            <el-option v-for="floor in floors" :key="floor.id" :label="floor.name" :value="floor.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="车位编号" prop="spaceNumber">
          <el-input v-model="spaceForm.spaceNumber" placeholder="如: B1-001" />
        </el-form-item>
        <el-form-item label="车位类型" prop="type">
          <el-select v-model="spaceForm.type" style="width: 100%">
            <el-option label="普通车位" value="normal" />
            <el-option label="无障碍车位" value="disabled" />
            <el-option label="VIP车位" value="vip" />
            <el-option label="充电车位" value="charging" />
          </el-select>
        </el-form-item>
        <el-form-item label="传感器类型" prop="sensorType">
          <el-select v-model="spaceForm.sensorType" style="width: 100%">
            <el-option label="地感线圈" value="loop" />
            <el-option label="摄像头" value="camera" />
          </el-select>
        </el-form-item>
        <el-form-item label="位置">
          <el-row :gutter="10">
            <el-col :span="12">
              <el-input v-model.number="spaceForm.positionX" placeholder="X坐标">
                <template #prepend>X</template>
              </el-input>
            </el-col>
            <el-col :span="12">
              <el-input v-model.number="spaceForm.positionY" placeholder="Y坐标">
                <template #prepend>Y</template>
              </el-input>
            </el-col>
          </el-row>
        </el-form-item>
        <el-form-item label="尺寸">
          <el-row :gutter="10">
            <el-col :span="12">
              <el-input v-model.number="spaceForm.width" placeholder="宽度">
                <template #prepend>宽</template>
              </el-input>
            </el-col>
            <el-col :span="12">
              <el-input v-model.number="spaceForm.height" placeholder="高度">
                <template #prepend>高</template>
              </el-input>
            </el-col>
          </el-row>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveSpace">保存</el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="batchDialogVisible" title="批量添加车位" width="500px">
      <el-form :model="batchForm" label-width="100px">
        <el-form-item label="楼层">
          <el-select v-model="batchForm.floorId" style="width: 100%">
            <el-option v-for="floor in floors" :key="floor.id" :label="floor.name" :value="floor.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="数量">
          <el-input-number v-model="batchForm.count" :min="1" :max="100" />
        </el-form-item>
        <el-form-item label="起始编号">
          <el-input v-model="batchForm.startNumber" placeholder="如: 1" />
        </el-form-item>
        <el-form-item label="编号前缀">
          <el-input v-model="batchForm.prefix" placeholder="如: B1-" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmBatchAdd">确认添加</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useParkingStore } from '@/stores/parking';
import dayjs from 'dayjs';
import { Plus, DocumentAdd } from '@element-plus/icons-vue';

const parkingStore = useParkingStore();
const loading = ref(false);
const floors = ref([]);
const spaces = ref([]);
const selectedSpaces = ref([]);
const dialogVisible = ref(false);
const batchDialogVisible = ref(false);
const formRef = ref(null);
const isEdit = ref(false);

const filters = reactive({
  floorId: null,
  status: ''
});

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
});

const spaceForm = reactive({
  floorId: null,
  parkingLotId: 1,
  spaceNumber: '',
  type: 'normal',
  sensorType: 'loop',
  positionX: 0,
  positionY: 0,
  width: 100,
  height: 60
});

const batchForm = reactive({
  floorId: null,
  count: 10,
  startNumber: 1,
  prefix: ''
});

const formRules = {
  floorId: [{ required: true, message: '请选择楼层', trigger: 'change' }],
  spaceNumber: [{ required: true, message: '请输入车位编号', trigger: 'blur' }]
};

const formatTime = (time) => dayjs(time).format('YYYY-MM-DD HH:mm:ss');

const getFloorName = (floorId) => {
  const floor = floors.value.find(f => f.id === floorId);
  return floor?.name || '-';
};

const getTypeText = (type) => {
  const texts = { normal: '普通', disabled: '无障碍', vip: 'VIP', charging: '充电' };
  return texts[type] || type;
};

const getTypeTag = (type) => {
  const tags = { normal: '', disabled: 'danger', vip: 'warning', charging: 'primary' };
  return tags[type] || '';
};

const getStatusType = (status) => {
  const types = { available: 'success', occupied: 'danger', booked: 'warning', maintenance: 'info' };
  return types[status] || 'info';
};

const getStatusText = (status) => {
  const texts = { available: '空闲', occupied: '已停车', booked: '已预订', maintenance: '维护中' };
  return texts[status] || status;
};

const handleSelectionChange = (val) => {
  selectedSpaces.value = val;
};

const addSpace = () => {
  isEdit.value = false;
  Object.assign(spaceForm, {
    floorId: null,
    parkingLotId: 1,
    spaceNumber: '',
    type: 'normal',
    sensorType: 'loop',
    positionX: 0,
    positionY: 0,
    width: 100,
    height: 60
  });
  dialogVisible.value = true;
};

const editSpace = (row) => {
  isEdit.value = true;
  Object.assign(spaceForm, row);
  dialogVisible.value = true;
};

const deleteSpace = async (row) => {
  try {
    await ElMessageBox.confirm(`确定要删除车位 ${row.spaceNumber} 吗？`, '提示', { type: 'warning' });
    await parkingStore.deleteSpace(row.id);
    ElMessage.success('删除成功');
    loadSpaces();
  } catch (e) {}
};

const batchAdd = () => {
  batchForm.prefix = '';
  if (filters.floorId) {
    const floor = floors.value.find(f => f.id === filters.floorId);
    if (floor) batchForm.prefix = `${floor.name}-`;
  }
  batchDialogVisible.value = true;
};

const confirmBatchAdd = async () => {
  const floor = floors.value.find(f => f.id === batchForm.floorId);
  const spacesToAdd = [];
  
  for (let i = 0; i < batchForm.count; i++) {
    const num = parseInt(batchForm.startNumber) + i;
    const row = Math.floor(i / 5);
    const col = i % 5;
    spacesToAdd.push({
      floorId: batchForm.floorId,
      parkingLotId: 1,
      spaceNumber: `${batchForm.prefix}${String(num).padStart(3, '0')}`,
      type: 'normal',
      sensorType: 'loop',
      positionX: 50 + col * 120,
      positionY: 50 + row * 120,
      width: 100,
      height: 60
    });
  }
  
  try {
    await parkingStore.batchAddSpaces(spacesToAdd);
    ElMessage.success(`成功添加 ${batchForm.count} 个车位`);
    batchDialogVisible.value = false;
    loadSpaces();
  } catch (err) {
    ElMessage.error('批量添加失败');
  }
};

const saveSpace = async () => {
  try {
    await formRef.value.validate();
    if (isEdit.value) {
      await parkingStore.updateSpace(spaceForm.id, spaceForm);
      ElMessage.success('更新成功');
    } else {
      await parkingStore.addSpace(spaceForm);
      ElMessage.success('添加成功');
    }
    dialogVisible.value = false;
    loadSpaces();
  } catch (err) {
    if (err.message) ElMessage.error(err.message);
  }
};

const loadSpaces = async () => {
  loading.value = true;
  try {
    await parkingStore.fetchSpaces(1, filters.floorId, filters.status);
    spaces.value = parkingStore.spaces;
    pagination.total = spaces.value.length;
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  await parkingStore.fetchFloors(1);
  floors.value = parkingStore.floors;
  if (floors.value.length > 0) {
    filters.floorId = floors.value[0].id;
    batchForm.floorId = floors.value[0].id;
  }
  await loadSpaces();
});
</script>

<style scoped>
.spaces-management { padding-bottom: 20px; }
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-actions { display: flex; align-items: center; }
</style>
