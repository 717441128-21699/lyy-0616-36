import React, { useState, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, Button, Picker } from '@tarojs/components'
import Taro from '@tarojs/taro'
import classnames from 'classnames'
import dayjs from 'dayjs'
import styles from './index.module.scss'
import { useParkingStore } from '@/store/useParkingStore'
import SpaceCard from '@/components/SpaceCard'
import { ParkingSpace, Booking } from '@/types'

const BookingPage: React.FC = () => {
  const {
    selectedParkingLot,
    selectedVehicle,
    availableSpaces,
    bookings,
    isLoading,
    fetchAvailableSpaces,
    fetchBookings,
    createBooking,
    payBooking,
    cancelBooking
  } = useParkingStore()

  const [activeTab, setActiveTab] = useState<'booking' | 'records'>('booking')
  const [recordTab, setRecordTab] = useState<'all' | 'pending' | 'paid' | 'cancelled'>('all')
  const [selectedSpace, setSelectedSpace] = useState<ParkingSpace | null>(null)
  const [startDate, setStartDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [startHour, setStartHour] = useState(dayjs().add(1, 'hour').format('HH'))
  const [endDate, setEndDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [endHour, setEndHour] = useState(dayjs().add(3, 'hour').format('HH'))

  const startTime = `${startDate} ${startHour}:00`
  const endTime = `${endDate} ${endHour}:00`

  const hourRange = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))

  const loadAvailableSpaces = useCallback(async () => {
    if (!selectedParkingLot) return
    try {
      await fetchAvailableSpaces(startTime, endTime)
      setSelectedSpace(null)
    } catch (err) {
      console.error('[Booking] 加载可用车位失败', err)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    }
  }, [selectedParkingLot, startTime, endTime, fetchAvailableSpaces])

  const loadBookings = useCallback(async () => {
    try {
      await fetchBookings()
    } catch (err) {
      console.error('[Booking] 加载预订记录失败', err)
    }
  }, [fetchBookings])

  useEffect(() => {
    if (activeTab === 'booking') {
      loadAvailableSpaces()
    } else {
      loadBookings()
    }
  }, [activeTab, loadAvailableSpaces, loadBookings])

  const onPullDownRefresh = async () => {
    if (activeTab === 'booking') {
      await loadAvailableSpaces()
    } else {
      await loadBookings()
    }
    Taro.stopPullDownRefresh()
  }

  useEffect(() => {
    Taro.eventCenter.on('onPullDownRefresh', onPullDownRefresh)
    return () => {
      Taro.eventCenter.off('onPullDownRefresh', onPullDownRefresh)
    }
  }, [onPullDownRefresh])

  const handleSpaceSelect = (space: ParkingSpace) => {
    if (space.status !== 'available') {
      Taro.showToast({ title: '该车位不可预订', icon: 'none' })
      return
    }
    setSelectedSpace(selectedSpace?.id === space.id ? null : space)
  }

  const handleStartDateChange = (e: any) => {
    setStartDate(e.detail.value)
  }

  const handleStartHourChange = (e: any) => {
    setStartHour(hourRange[e.detail.value])
  }

  const handleEndDateChange = (e: any) => {
    setEndDate(e.detail.value)
  }

  const handleEndHourChange = (e: any) => {
    setEndHour(hourRange[e.detail.value])
  }

  const calculateAmount = () => {
    if (!selectedParkingLot) return 0
    const hours = dayjs(endTime).diff(dayjs(startTime), 'hour')
    return Math.max(0, hours * (selectedParkingLot.hourlyRate || 5))
  }

  const handleCreateBooking = async () => {
    if (!selectedVehicle) {
      Taro.showToast({ title: '请先添加车辆', icon: 'none' })
      return
    }
    if (!selectedSpace) {
      Taro.showToast({ title: '请选择车位', icon: 'none' })
      return
    }
    if (!selectedParkingLot) return

    try {
      const res = await Taro.showModal({
        title: '确认预订',
        content: `预订 ${selectedSpace.spaceNumber} 车位\n时段: ${startTime} ~ ${endTime}\n费用: ¥${calculateAmount()}`,
        confirmText: '确认支付'
      })

      if (!res.confirm) return

      await createBooking({
        openid: 'wx_user_001',
        plateNumber: selectedVehicle.plateNumber,
        parkingLotId: selectedParkingLot.id,
        spaceId: selectedSpace.id,
        startTime,
        endTime
      })

      Taro.showToast({ title: '预订成功', icon: 'success' })
      setActiveTab('records')
      setSelectedSpace(null)
    } catch (err) {
      console.error('[Booking] 创建预订失败', err)
      Taro.showToast({ title: '预订失败', icon: 'none' })
    }
  }

  const handlePay = async (booking: Booking) => {
    try {
      const res = await Taro.showModal({
        title: '支付确认',
        content: `支付金额: ¥${booking.amount}`,
        confirmText: '确认支付'
      })
      if (!res.confirm) return

      await payBooking(booking.id)
      Taro.showToast({ title: '支付成功', icon: 'success' })
      await loadBookings()
    } catch (err) {
      console.error('[Booking] 支付失败', err)
      Taro.showToast({ title: '支付失败', icon: 'none' })
    }
  }

  const handleCancel = async (booking: Booking) => {
    try {
      const res = await Taro.showModal({
        title: '取消预订',
        content: '确定要取消该预订吗？',
        confirmColor: '#F53F3F'
      })
      if (!res.confirm) return

      await cancelBooking(booking.id)
      Taro.showToast({ title: '已取消', icon: 'success' })
      await loadBookings()
    } catch (err) {
      console.error('[Booking] 取消失败', err)
      Taro.showToast({ title: '取消失败', icon: 'none' })
    }
  }

  const getStatusText = (status: string) => {
    const map: Record<string, string> = {
      pending: '待支付',
      paid: '已支付',
      checked_in: '已入场',
      cancelled: '已取消'
    }
    return map[status] || status
  }

  const filteredBookings = bookings.filter(b => {
    if (recordTab === 'all') return true
    return b.status === recordTab
  })

  const amount = calculateAmount()

  return (
    <ScrollView scrollY className={styles.pageContainer}>
      <View className={styles.tabs}>
        <View
          className={classnames(styles.tabItem, activeTab === 'booking' && styles.active)}
          onClick={() => setActiveTab('booking')}
        >
          <Text>车位预订</Text>
        </View>
        <View
          className={classnames(styles.tabItem, activeTab === 'records' && styles.active)}
          onClick={() => setActiveTab('records')}
        >
          <Text>我的预订</Text>
        </View>
      </View>

      {activeTab === 'booking' ? (
        <>
          <View className={styles.timeSelector}>
            <Text className={styles.timeTitle}>选择预订时段</Text>
            <View className={styles.timeRow}>
              <Text className={styles.timeLabel}>开始</Text>
              <Picker mode='date' value={startDate} onChange={handleStartDateChange}>
                <View className={styles.timePicker}>
                  <Text className={styles.timeText}>{startDate}</Text>
                  <Text className={styles.timeIcon}>📅</Text>
                </View>
              </Picker>
              <Picker mode='selector' range={hourRange} value={parseInt(startHour)} onChange={handleStartHourChange}>
                <View className={styles.timePicker}>
                  <Text className={styles.timeText}>{startHour}:00</Text>
                  <Text className={styles.timeIcon}>�</Text>
                </View>
              </Picker>
            </View>
            <View className={styles.timeRow}>
              <Text className={styles.timeLabel}>结束</Text>
              <Picker mode='date' value={endDate} onChange={handleEndDateChange}>
                <View className={styles.timePicker}>
                  <Text className={styles.timeText}>{endDate}</Text>
                  <Text className={styles.timeIcon}>📅</Text>
                </View>
              </Picker>
              <Picker mode='selector' range={hourRange} value={parseInt(endHour)} onChange={handleEndHourChange}>
                <View className={styles.timePicker}>
                  <Text className={styles.timeText}>{endHour}:00</Text>
                  <Text className={styles.timeIcon}>�</Text>
                </View>
              </Picker>
            </View>
            <Button
              className={styles.queryBtn}
              onClick={loadAvailableSpaces}
              loading={isLoading}
            >
              查询可用车位
            </Button>
          </View>

          {selectedVehicle && (
            <View className={styles.sectionHeader}>
              <Text className={styles.sectionTitle}>为 {selectedVehicle.plateNumber} 预订</Text>
              <Text className={styles.spaceCount}>
                共 {availableSpaces.length} 个可用车位
              </Text>
            </View>
          )}

          {isLoading ? (
            <View className={styles.loading}>加载中...</View>
          ) : availableSpaces.length === 0 ? (
            <View className={styles.emptyState}>
              <Text className={styles.emptyIcon}>🚫</Text>
              <Text className={styles.emptyText}>该时段暂无可用车位</Text>
            </View>
          ) : (
            <View className={styles.spaceGrid}>
              {availableSpaces.map(space => (
                <SpaceCard
                  key={space.id}
                  space={space}
                  selected={selectedSpace?.id === space.id}
                  onClick={() => handleSpaceSelect(space)}
                  showDetails={false}
                />
              ))}
            </View>
          )}

          <View className={styles.bookingFooter}>
            <View className={styles.selectedInfo}>
              {selectedSpace ? (
                <>
                  <View>
                    <Text className={styles.selectedLabel}>已选车位</Text>
                    <Text className={styles.selectedValue}> {selectedSpace.spaceNumber}</Text>
                  </View>
                  <Text className={styles.totalAmount}>¥{amount}</Text>
                </>
              ) : (
                <Text className={styles.selectedLabel}>请选择车位</Text>
              )}
            </View>
            <Button
              className={styles.bookBtn}
              onClick={handleCreateBooking}
              disabled={!selectedSpace || !selectedVehicle}
            >
              确认预订
            </Button>
          </View>
        </>
      ) : (
        <>
          <View className={styles.tabs}>
            {(['all', 'pending', 'paid', 'cancelled'] as const).map(tab => (
              <View
                key={tab}
                className={classnames(styles.tabItem, recordTab === tab && styles.active)}
                onClick={() => setRecordTab(tab)}
              >
                <Text>{tab === 'all' ? '全部' : getStatusText(tab)}</Text>
              </View>
            ))}
          </View>

          <View className={styles.bookingList}>
            {filteredBookings.length === 0 ? (
              <View className={styles.emptyState}>
                <Text className={styles.emptyIcon}>📋</Text>
                <Text className={styles.emptyText}>暂无预订记录</Text>
              </View>
            ) : (
              filteredBookings.map(booking => (
                <View key={booking.id} className={styles.bookingCard}>
                  <View className={styles.bookingHeader}>
                    <Text className={styles.bookingNo}>{booking.bookingNo}</Text>
                    <View className={classnames(styles.bookingStatus, styles[booking.status])}>
                      <Text>{getStatusText(booking.status)}</Text>
                    </View>
                  </View>
                  <View className={styles.bookingInfo}>
                    <View className={styles.bookingRow}>
                      <Text className={styles.bookingLabel}>车牌号</Text>
                      <Text className={styles.bookingValue}>{booking.plateNumber}</Text>
                    </View>
                    <View className={styles.bookingRow}>
                      <Text className={styles.bookingLabel}>车位</Text>
                      <Text className={styles.bookingValue}>{booking.spaceNumber || '-'}</Text>
                    </View>
                    <View className={styles.bookingRow}>
                      <Text className={styles.bookingLabel}>开始时间</Text>
                      <Text className={styles.bookingValue}>
                        {dayjs(booking.startTime).format('MM-DD HH:mm')}
                      </Text>
                    </View>
                    <View className={styles.bookingRow}>
                      <Text className={styles.bookingLabel}>结束时间</Text>
                      <Text className={styles.bookingValue}>
                        {dayjs(booking.endTime).format('MM-DD HH:mm')}
                      </Text>
                    </View>
                    <View className={styles.bookingRow}>
                      <Text className={styles.bookingLabel}>费用</Text>
                      <Text className={classnames(styles.bookingValue, styles.totalAmount)}>
                        ¥{booking.amount}
                      </Text>
                    </View>
                  </View>
                  {booking.status === 'pending' && (
                    <View className={styles.bookingActions}>
                      <Button
                        className={classnames(styles.actionBtn, styles.danger)}
                        onClick={() => handleCancel(booking)}
                      >
                        取消
                      </Button>
                      <Button
                        className={classnames(styles.actionBtn, styles.primary)}
                        onClick={() => handlePay(booking)}
                      >
                        去支付
                      </Button>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  )
}

export default BookingPage
