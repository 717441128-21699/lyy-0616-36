<template>
  <div class="monthly-management">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>月租车辆管理</span>
          <div class="header-actions">
            <el-input
              v-model="searchPlateNumber"
              placeholder="按车牌号搜索"
              clearable
              style="width: 200px; margin-right: 10px"
              @keyup.enter="handleSearch"
              @clear="handleSearch"
            >
              <template #append>
                <el-button @click="handleSearch">
                  <el-icon><Search /></el-icon>
                </el-button>
              </template>
            </el-input>
            <el-button type="primary" @click="handleAdd">
              <el-icon><Plus /></el-icon>
              新增
            </el-button>
          </div>
        </div>
      </template>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="plateNumber" label="车牌号" width="140" />
        <el-table-column prop="ownerName" label="车主姓名" width="120" />
        <el-table-column prop="ownerPhone" label="联系电话" width="140" />
        <el-table-column prop="startDate" label="开始日期" width="140">
          <template #default="{ row }">
            {{ formatDate(row.startDate) }}
          </template>
        </el-table-column>
        <el-table-column prop="endDate" label="结束日期" width="140">
          <template #default="{ row }">
            {{ formatDate(row.endDate) }}
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="费用" width="120">
          <template #default="{ row }">
            ¥{{ row.amount || 0 }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="getStatusType(row)">
              {{ getStatusText(row) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click="handleEdit(row)">
              编辑
            </el-button>
            <el-button type="success" size="small" link @click="handleRenew(row)">
              续费
            </el-button>
            <el-button type="danger" size="small" link @click="handleDelete(row)">
              删除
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
        @size-change="loadMonthlyCards"
        @current-change="loadMonthlyCards"
      />
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑月租' : isRenew ? '续费月租' : '新增月租'"
      width="500px"
    >
      <el-form :model="form" :rules="formRules" ref="formRef" label-width="100px">
        <el-form-item label="车牌号" prop="plateNumber">
          <el-input v-model="form.plateNumber" :disabled="isEdit || isRenew" />
        </el-form-item>
        <el-form-item label="车主姓名" prop="ownerName">
          <el-input v-model="form.ownerName" />
        </el-form-item>
        <el-form-item label="联系电话" prop="ownerPhone">
          <el-input v-model="form.ownerPhone" />
        </el-form-item>
        <el-form-item label="开始日期" prop="startDate">
          <el-date-picker
            v-model="form.startDate"
            type="date"
            value-format="YYYY-MM-DD"
            style="width: 100%"
            :disabled="isEdit"
          />
        </el-form-item>
        <el-form-item label="结束日期" prop="endDate">
          <el-date-picker
            v-model="form.endDate"
            type="date"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="费用" prop="amount">
          <el-input-number v-model="form.amount" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态" v-if="isEdit">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="生效中" value="active" />
            <el-option label="已过期" value="expired" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailDialogVisible" title="月租详情" width="500px">
      <el-descriptions :column="2" border v-if="currentRecord">
        <el-descriptions-item label="车牌号">
          {{ currentRecord.plateNumber }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(currentRecord)">
            {{ getStatusText(currentRecord) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="车主姓名">
          {{ currentRecord.ownerName || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="联系电话">
          {{ currentRecord.ownerPhone || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="开始日期">
          {{ formatDate(currentRecord.startDate) }}
        </el-descriptions-item>
        <el-descriptions-item label="结束日期">
          {{ formatDate(currentRecord.endDate) }}
        </el-descriptions-item>
        <el-descriptions-item label="费用">
          ¥{{ currentRecord.amount || 0 }}
        </el-descriptions-item>
        <el-descriptions-item label="是否支付">
          {{ currentRecord.paid ? '已支付' : '未支付' }}
        </el-descriptions-item>
        <el-descriptions-item label="剩余天数">
          {{ getRemainingDays(currentRecord) }} 天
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
import { Search, Plus } from '@element-plus/icons-vue'

const parkingStore = useParkingStore()
const loading = ref(false)
const tableData = ref([])
const dialogVisible = ref(false)
const detailDialogVisible = ref(false)
const formRef = ref(null)
const isEdit = ref(false)
const isRenew = ref(false)
const searchPlateNumber = ref('')
const currentRecord = ref(null)

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

const form = reactive({
  id: null,
  plateNumber: '',
  ownerName: '',
  ownerPhone: '',
  startDate: '',
  endDate: '',
  amount: 300,
  status: 'active'
})

const formRules = {
  plateNumber: [{ required: true, message: '请输入车牌号', trigger: 'blur' }],
  startDate: [{ required: true, message: '请选择开始日期', trigger: 'change' }],
  endDate: [{ required: true, message: '请选择结束日期', trigger: 'change' }],
  amount: [{ required: true, message: '请输入费用', trigger: 'blur' }]
}

const formatDate = (date) => {
  return date ? dayjs(date).format('YYYY-MM-DD') : '-'
}

const getStatusType = (row) => {
  if (row.status === 'cancelled') return 'info'
  const now = dayjs()
  const endDate = dayjs(row.endDate)
  if (now.isAfter(endDate)) return 'danger'
  if (now.isBefore(dayjs(row.startDate))) return 'warning'
  return 'success'
}

const getStatusText = (row) => {
  if (row.status === 'cancelled') return '已取消'
  const now = dayjs()
  const endDate = dayjs(row.endDate)
  if (now.isAfter(endDate)) return '已过期'
  if (now.isBefore(dayjs(row.startDate))) return '未生效'
  return '生效中'
}

const getRemainingDays = (row) => {
  const now = dayjs()
  const endDate = dayjs(row.endDate)
  if (now.isAfter(endDate)) return 0
  return endDate.diff(now, 'day') + 1
}

const handleSearch = () => {
  pagination.page = 1
  loadMonthlyCards()
}

const handleAdd = () => {
  isEdit.value = false
  isRenew.value = false
  Object.assign(form, {
    id: null,
    plateNumber: '',
    ownerName: '',
    ownerPhone: '',
    startDate: dayjs().format('YYYY-MM-DD'),
    endDate: dayjs().add(1, 'month').format('YYYY-MM-DD'),
    amount: 300,
    status: 'active'
  })
  dialogVisible.value = true
}

const handleEdit = (row) => {
  isEdit.value = true
  isRenew.value = false
  Object.assign(form, {
    id: row.id,
    plateNumber: row.plateNumber,
    ownerName: row.ownerName || '',
    ownerPhone: row.ownerPhone || '',
    startDate: formatDate(row.startDate),
    endDate: formatDate(row.endDate),
    amount: row.amount || 300,
    status: row.status
  })
  dialogVisible.value = true
}

const handleRenew = (row) => {
  isEdit.value = false
  isRenew.value = true
  const currentEndDate = dayjs(row.endDate)
  const newStartDate = currentEndDate.isAfter(dayjs()) ? currentEndDate.add(1, 'day') : dayjs()
  Object.assign(form, {
    id: row.id,
    plateNumber: row.plateNumber,
    ownerName: row.ownerName || '',
    ownerPhone: row.ownerPhone || '',
    startDate: newStartDate.format('YYYY-MM-DD'),
    endDate: newStartDate.add(1, 'month').format('YYYY-MM-DD'),
    amount: 300,
    status: 'active'
  })
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除车牌号 ${row.plateNumber} 的月租吗？`,
      '提示',
      { type: 'warning' }
    )
    await parkingStore.deleteMonthlyCard(row.id)
    ElMessage.success('删除成功')
    loadMonthlyCards()
  } catch (e) {}
}

const handleSave = async () => {
  try {
    await formRef.value.validate()
    const data = {
      ...form,
      parkingLotId: 1
    }
    if (isRenew.value) {
      await parkingStore.renewMonthlyCard(form.id, data)
      ElMessage.success('续费成功')
    } else if (isEdit.value) {
      await parkingStore.updateMonthlyCard(form.id, data)
      ElMessage.success('更新成功')
    } else {
      await parkingStore.addMonthlyCard(data)
      ElMessage.success('添加成功')
    }
    dialogVisible.value = false
    loadMonthlyCards()
  } catch (err) {
    if (err.message) ElMessage.error(err.message)
  }
}

const loadMonthlyCards = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    if (searchPlateNumber.value) {
      params.plateNumber = searchPlateNumber.value
    }
    const res = await parkingStore.fetchMonthlyCards(params)
    tableData.value = res.list || []
    pagination.total = res.total || 0
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadMonthlyCards()
})
</script>

<style scoped>
.monthly-management { padding-bottom: 20px; }
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-actions { display: flex; align-items: center; }
</style>
