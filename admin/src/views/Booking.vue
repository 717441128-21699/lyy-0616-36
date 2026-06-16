<template>
  <div class="booking-management">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>预订管理</span>
          <div class="header-actions">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索预订号/车牌号"
              clearable
              style="width: 220px; margin-right: 10px"
              @keyup.enter="handleSearch"
              @clear="handleSearch"
            >
              <template #append>
                <el-button @click="handleSearch">
                  <el-icon><Search /></el-icon>
                </el-button>
              </template>
            </el-input>
            <el-select
              v-model="filters.status"
              placeholder="状态筛选"
              clearable
              style="width: 140px"
              @change="handleSearch"
            >
              <el-option label="待支付" value="pending" />
              <el-option label="已支付" value="paid" />
              <el-option label="已入场" value="checked_in" />
              <el-option label="已取消" value="cancelled" />
            </el-select>
          </div>
        </div>
      </template>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="bookingNo" label="预订号" width="180" />
        <el-table-column prop="plateNumber" label="车牌号" width="140" />
        <el-table-column prop="spaceNumber" label="车位号" width="120">
          <template #default="{ row }">
            {{ row.ParkingSpace?.spaceNumber || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="startTime" label="预订时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.startTime) }}
          </template>
        </el-table-column>
        <el-table-column prop="endTime" label="结束时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.endTime) }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="金额" width="120">
          <template #default="{ row }">
            ¥{{ row.amount || 0 }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click="handleViewDetail(row)">
              查看详情
            </el-button>
            <el-button
              type="danger"
              size="small"
              link
              @click="handleCancel(row)"
              :disabled="row.status === 'checked_in' || row.status === 'cancelled'"
            >
              取消预订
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
        @size-change="loadBookings"
        @current-change="loadBookings"
      />
    </el-card>

    <el-dialog v-model="detailDialogVisible" title="预订详情" width="500px">
      <el-descriptions :column="2" border v-if="currentRecord">
        <el-descriptions-item label="预订号">
          {{ currentRecord.bookingNo }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(currentRecord.status)">
            {{ getStatusText(currentRecord.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="车牌号">
          {{ currentRecord.plateNumber }}
        </el-descriptions-item>
        <el-descriptions-item label="车位号">
          {{ currentRecord.ParkingSpace?.spaceNumber || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="停车场">
          {{ currentRecord.ParkingLot?.name || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="金额">
          ¥{{ currentRecord.amount || 0 }}
        </el-descriptions-item>
        <el-descriptions-item label="预订开始" :span="2">
          {{ formatDateTime(currentRecord.startTime) }}
        </el-descriptions-item>
        <el-descriptions-item label="预订结束" :span="2">
          {{ formatDateTime(currentRecord.endTime) }}
        </el-descriptions-item>
        <el-descriptions-item label="创建时间" :span="2">
          {{ formatDateTime(currentRecord.createdAt) }}
        </el-descriptions-item>
        <el-descriptions-item label="是否支付">
          {{ currentRecord.paid ? '已支付' : '未支付' }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useParkingStore } from '@/stores/parking'
import dayjs from 'dayjs'
import { Search } from '@element-plus/icons-vue'
import request from '@/utils/request'

const parkingStore = useParkingStore()
const loading = ref(false)
const tableData = ref([])
const detailDialogVisible = ref(false)
const searchKeyword = ref('')
const currentRecord = ref(null)

const filters = reactive({
  status: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

const formatDateTime = (time) => {
  return time ? dayjs(time).format('YYYY-MM-DD HH:mm:ss') : '-'
}

const getStatusType = (status) => {
  const types = {
    pending: 'warning',
    paid: 'primary',
    checked_in: 'success',
    cancelled: 'info'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待支付',
    paid: '已支付',
    checked_in: '已入场',
    cancelled: '已取消'
  }
  return texts[status] || status
}

const handleSearch = () => {
  pagination.page = 1
  loadBookings()
}

const handleViewDetail = (row) => {
  currentRecord.value = row
  detailDialogVisible.value = true
}

const handleCancel = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要取消预订 ${row.bookingNo} 吗？`,
      '提示',
      { type: 'warning' }
    )
    await parkingStore.cancelBooking(row.id)
    ElMessage.success('取消成功')
    loadBookings()
  } catch (e) {}
}

const loadBookings = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      admin: true
    }
    if (filters.status) params.status = filters.status
    if (searchKeyword.value) params.keyword = searchKeyword.value

    const res = await request.get('/booking/admin', { params })
    tableData.value = res.data?.list || []
    pagination.total = res.data?.total || 0
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadBookings()
})
</script>

<style scoped>
.booking-management { padding-bottom: 20px; }
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-actions { display: flex; align-items: center; }
</style>
