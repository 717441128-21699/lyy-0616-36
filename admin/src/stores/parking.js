import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import request from '@/utils/request'
import socket from '@/utils/socket'

export const useParkingStore = defineStore('parking', () => {
  const spaces = ref([])
  const floors = ref([])
  const parkingLots = ref([])
  const records = ref([])
  const monthlyCards = ref([])
  const bookings = ref([])
  const stats = ref({})
  const overview = ref({})
  const revenueData = ref([])
  const heatmapData = ref({})
  const loading = ref(false)

  const availableSpaces = computed(() =>
    spaces.value.filter(s => s.status === 'available').length
  )

  const occupiedSpaces = computed(() =>
    spaces.value.filter(s => s.status === 'occupied').length
  )

  async function fetchOverview() {
    const res = await request.get('/stats/overview')
    overview.value = res.data || res
    return overview.value
  }

  async function fetchParkingLots() {
    const res = await request.get('/parking')
    parkingLots.value = res.data || res
    return parkingLots.value
  }

  async function fetchSpaces(params) {
    loading.value = true
    try {
      const res = await request.get('/parking/spaces', { params })
      spaces.value = res.data || res
    } finally {
      loading.value = false
    }
  }

  async function addSpace(data) {
    return request.post('/parking/spaces', data)
  }

  async function updateSpace(id, data) {
    return request.put(`/parking/spaces/${id}`, data)
  }

  async function deleteSpace(id) {
    return request.delete(`/parking/spaces/${id}`)
  }

  async function batchAddSpaces(data) {
    return request.post('/parking/spaces/batch', data)
  }

  async function fetchFloors(parkingLotId) {
    const res = await request.get(`/parking/${parkingLotId || 1}/floors`)
    floors.value = res.data || res
    return floors.value
  }

  async function fetchRevenueData(params) {
    const res = await request.get('/stats/revenue', { params })
    revenueData.value = res.data || res
    return revenueData.value
  }

  async function fetchHeatmapData(params) {
    const res = await request.get('/stats/heatmap', { params })
    heatmapData.value = res.data || res
    return heatmapData.value
  }

  function updateSpaces(newSpaces) {
    spaces.value = newSpaces
  }

  async function fetchRecords(params) {
    loading.value = true
    try {
      const res = await request.get('/records', { params })
      records.value = res.data || res
      return records.value
    } finally {
      loading.value = false
    }
  }

  async function fetchRecordById(id) {
    return request.get(`/records/${id}`)
  }

  async function queryFee(data) {
    return request.post('/records/query-fee', data)
  }

  async function fetchMonthlyCards(params) {
    const res = await request.get('/monthly', { params })
    monthlyCards.value = res.data || res
    return monthlyCards.value
  }

  async function addMonthlyCard(data) {
    return request.post('/monthly', data)
  }

  async function updateMonthlyCard(id, data) {
    return request.put(`/monthly/${id}`, data)
  }

  async function deleteMonthlyCard(id) {
    return request.delete(`/monthly/${id}`)
  }

  async function renewMonthlyCard(id, data) {
    return request.post(`/monthly/${id}/renew`, data)
  }

  async function fetchBookings(params) {
    const res = await request.get('/booking', { params })
    bookings.value = res.data || res
    return bookings.value
  }

  async function cancelBooking(id) {
    return request.post(`/booking/${id}/cancel`)
  }

  async function fetchStats(type, params) {
    const res = await request.get(`/stats/${type}`, { params })
    stats.value = res.data || res
    return stats.value
  }

  function initSocket() {
    socket.connect()
    socket.on('parking:update', (data) => {
      const index = spaces.value.findIndex(s => s.id === data.id)
      if (index !== -1) {
        spaces.value[index] = { ...spaces.value[index], ...data }
      }
    })
  }

  function disposeSocket() {
    socket.disconnect()
  }

  return {
    spaces,
    floors,
    parkingLots,
    records,
    monthlyCards,
    bookings,
    stats,
    overview,
    revenueData,
    heatmapData,
    loading,
    availableSpaces,
    occupiedSpaces,
    fetchOverview,
    fetchParkingLots,
    fetchSpaces,
    addSpace,
    updateSpace,
    deleteSpace,
    batchAddSpaces,
    fetchFloors,
    fetchRevenueData,
    fetchHeatmapData,
    updateSpaces,
    fetchRecords,
    fetchRecordById,
    queryFee,
    fetchMonthlyCards,
    addMonthlyCard,
    updateMonthlyCard,
    deleteMonthlyCard,
    renewMonthlyCard,
    fetchBookings,
    cancelBooking,
    fetchStats,
    initSocket,
    disposeSocket
  }
})
