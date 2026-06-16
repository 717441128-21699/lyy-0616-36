<template>
  <div class="records-management">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>停车记录管理</span>
        </div>
      </template>

      <el-form :inline="true" :model="filters" class="filter-form">
        <el-form-item label="车牌号">
          <el-input
            v-model="filters.plateNumber"
            placeholder="请输入车牌号"
            clearable
            style="width: 180px"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select
            v-model="filters.status"
            placeholder="请选择状态"
            clearable
            style="width: 150px"
          >
            <el-option label="停车中" value="parking" />
            <el-option label="已完成" value="completed" />
            <el-option label="已支付" value="paid" />
          </el-select>
        </el-form-item>
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="filters.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 280px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="plateNumber" label="车牌号" width="140" />
        <el-table-column prop="entryTime" label="入场时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.entryTime) }}
          </template>
        </el-table-column>
        <el-table-column prop="exitTime" label="出场时间" width="180">
          <template #default="{ row }">
            {{ row.exitTime ? formatDateTime(row.exitTime) : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="duration" label="停车时长" width="140">
          <template #default="{ row }">
            {{ formatDuration(row.duration, row.entryTime) }}
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="费用" width="120">
          <template #default="{ row }">
            {{ row.isMonthly ? '免费' : `¥${row.amount || 0}` }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="isMonthly" label="是否月租" width="100">
          <template #default="{ row }">
            <el-tag size="small" :type="row.isMonthly ? 'warning' : 'primary'">
              {{ row.isMonthly ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click="handleViewDetail(row)">
              查看详情
            </el-button>
            <el-button
              type="success"
              size="small"
              link
              @click="handleQueryFee(row)"
              :disabled="row.status !== 'parking'"
            >
              费用查询
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :total="pagination.total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        style="margin-top: 20px; justify-content: flex-end; display: flex"
        @size-change="loadRecords"
        @current-change="loadRecords"
      />
    </el-card>

    <el-dialog v-model="detailDialogVisible" title="停车记录详情" width="500px">
      <el-descriptions :column="2" border v-if="currentRecord">
        <el-descriptions-item label="车牌号">
          {{ currentRecord.plateNumber }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(currentRecord.status)">
            {{ getStatusText(currentRecord.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="入场时间">
          {{ formatDateTime(currentRecord.entryTime) }}
        </el-descriptions-item>
        <el-descriptions-item label="出场时间">
          {{ currentRecord.exitTime ? formatDateTime(currentRecord.exitTime) : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="停车时长">
          {{ formatDuration(currentRecord.duration, currentRecord.entryTime) }}
        </el-descriptions-item>
        <el-descriptions-item label="费用">
          {{ currentRecord.isMonthly ? '免费' : `¥${currentRecord.amount || 0}` }}
        </el-descriptions-item>
        <el-descriptions-item label="是否月租">
          {{ currentRecord.isMonthly ? '是' : '否' }}
        </el-descriptions-item>
        <el-descriptions-item label="支付方式">
          {{ currentRecord.paymentMethod ? getPaymentMethodText(currentRecord.paymentMethod) : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="支付时间" :span="2">
          {{ currentRecord.paymentTime ? formatDateTime(currentRecord.paymentTime) : '-' }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <el-dialog v-model="feeDialogVisible" title="费用查询结果" width="400px">
      <div v-if="feeResult" class="fee-result">
        <div class="fee-item">
          <span class="label">车牌号：</span>
          <span class="value">{{ feeResult.plateNumber }}</span>
        </div>
        <div class="fee-item">
          <span class="label">入场时间：</span>
          <span class="value">{{ formatDateTime(feeResult.entryTime) }}</span>
        </div>
        <div class="fee-item">
          <span class="label">停车时长：</span>
          <span class="value">{{ formatDuration(feeResult.duration, feeResult.entryTime) }}</span>
        </div>
        <div class="fee-item total">
          <span class="label">费用：</span>
          <span class="value">{{ feeResult.isMonthly ? '月租免费' : `¥${feeResult.amount || 0}` }}</span>
        </div>
        <el-alert
          v-if="feeResult.message"
          :title="feeResult.message"
          type="info"
          show-icon
          style="margin-top: 15px"
        />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useParkingStore } from '@/stores/parking'
import dayjs from 'dayjs'
import { Search, Refresh } from '@element-plus/icons-vue'

const parkingStore = useParkingStore()
const loading = ref(false)
const tableData = ref([])
const detailDialogVisible = ref(false)
const feeDialogVisible = ref(false)
const currentRecord = ref(null)
const feeResult = ref(null)

const filters = reactive({
  plateNumber: '',
  status: '',
  dateRange: []
})

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

const formatDateTime = (time) => {
  return time ? dayjs(time).format('YYYY-MM-DD HH:mm:ss') : '-'
}

const formatDuration = (duration, entryTime) => {
  if (duration) {
    const hours = Math.floor(duration / 60)
    const mins = duration % 60
    return `${hours}小时${mins}分钟`
  }
  if (entryTime) {
    const mins = dayjs().diff(dayjs(entryTime), 'minute')
    const hours = Math.floor(mins / 60)
    const m = mins % 60
    return `${hours}小时${m}分钟`
  }
  return '-'
}

const getStatusType = (status) => {
  const types = { parking: 'warning', completed: 'success', paid: 'primary' }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = { parking: '停车中', completed: '已完成', paid: '已支付' }
  return texts[status] || status
}

const getPaymentMethodText = (method) => {
  const texts = { online: '在线支付', cash: '现金', card: '刷卡' }
  return texts[method] || method
}

const handleSearch = () => {
  pagination.page = 1
  loadRecords()
}

const handleReset = () => {
  filters.plateNumber = ''
  filters.status = ''
  filters.dateRange = []
  pagination.page = 1
  loadRecords()
}

const handleViewDetail = async (row) => {
  try {
    const res = await parkingStore.fetchRecordById(row.id)
    currentRecord.value = res.data
    detailDialogVisible.value = true
  } catch (err) {
    ElMessage.error('获取详情失败')
  }
}

const handleQueryFee = async (row) => {
  try {
    const res = await parkingStore.queryFee({
      plateNumber: row.plateNumber,
      parkingLotId: row.parkingLotId || 1
    })
    feeResult.value = res.data
    feeDialogVisible.value = true
  } catch (err) {
    ElMessage.error('费用查询失败')
  }
}

const loadRecords = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    if (filters.plateNumber) params.plateNumber = filters.plateNumber
    if (filters.status) params.status = filters.status
    if (filters.dateRange && filters.dateRange.length === 2) {
      params.startDate = filters.dateRange[0]
      params.endDate = filters.dateRange[1]
    }
    const res = await parkingStore.fetchRecords(params)
    tableData.value = res.list || []
    pagination.total = res.total || 0
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadRecords()
})
</script>

<style scoped>
.records-management { padding-bottom: 20px; }
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.filter-form { margin-bottom: 20px; }
.fee-result .fee-item {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid #eee;
}
.fee-result .fee-item:last-child { border-bottom: none; }
.fee-result .fee-item.total .value {
  font-size: 24px;
  font-weight: bold;
  color: #F56C6C;
}
.fee-result .label { color: #909399; }
.fee-result .value { color: #303133; }
</style>
