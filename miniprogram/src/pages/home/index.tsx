import React, { useState, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import classnames from 'classnames'
import dayjs from 'dayjs'
import styles from './index.module.scss'
import { useParkingStore } from '@/store/useParkingStore'
import ParkingCard from '@/components/ParkingCard'
import { ParkingLot } from '@/types'

const HomePage: React.FC = () => {
  const {
    parkingLots,
    selectedParkingLot,
    selectedVehicle,
    currentParking,
    fetchParkingLots,
    fetchVehicles,
    fetchCurrentParking,
    setSelectedParkingLot
  } = useParkingStore()

  const [currentTime, setCurrentTime] = useState(dayjs().format('YYYY-MM-DD HH:mm:ss'))
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(dayjs().format('YYYY-MM-DD HH:mm:ss'))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const loadData = useCallback(async () => {
    try {
      await Promise.all([
        fetchParkingLots(),
        fetchVehicles()
      ])
      if (selectedVehicle) {
        await fetchCurrentParking(selectedVehicle.plateNumber)
      }
    } catch (err) {
      console.error('[Home] 加载数据失败', err)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    }
  }, [fetchParkingLots, fetchVehicles, fetchCurrentParking, selectedVehicle])

  useEffect(() => {
    loadData()
  }, [loadData])

  const onPullDownRefresh = async () => {
    setRefreshing(true)
    try {
      await loadData()
    } finally {
      setRefreshing(false)
      Taro.stopPullDownRefresh()
    }
  }

  useEffect(() => {
    Taro.eventCenter.on('onPullDownRefresh', onPullDownRefresh)
    return () => {
      Taro.eventCenter.off('onPullDownRefresh', onPullDownRefresh)
    }
  }, [onPullDownRefresh])

  const handleParkingSelect = (lot: ParkingLot) => {
    setSelectedParkingLot(lot)
  }

  const handleQuickAction = (action: string) => {
    console.log('[Home] 快捷操作:', action)
    switch (action) {
      case 'booking':
        Taro.switchTab({ url: '/pages/booking/index' })
        break
      case 'payment':
        Taro.switchTab({ url: '/pages/payment/index' })
        break
      case 'vehicle':
        Taro.navigateTo({ url: '/pages/vehicle/index' })
        break
      case 'message':
        Taro.navigateTo({ url: '/pages/messages/index' })
        break
    }
  }

  const calculateDuration = (entryTime: string) => {
    const minutes = dayjs().diff(dayjs(entryTime), 'minute')
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}小时${mins}分钟`
  }

  const isFull = selectedParkingLot?.isFull
  const availableSpaces = selectedParkingLot?.availableSpaces || 0

  const quickActions = [
    { key: 'booking', icon: '📅', text: '车位预订', color: 'booking' },
    { key: 'payment', icon: '💳', text: '费用查询', color: 'payment' },
    { key: 'vehicle', icon: '🚗', text: '我的车辆', color: 'vehicle' },
    { key: 'message', icon: '🔔', text: '消息中心', color: 'message' }
  ]

  return (
    <ScrollView scrollY className={styles.pageContainer}>
      <View className={styles.entryScreen}>
        <Text
          className={classnames(styles.screenStatus, isFull ? styles.full : styles.available)}
        >
          {isFull ? '已满' : `空闲 ${availableSpaces} 位`}
        </Text>
        <Text className={styles.screenSubtext}>
          {selectedParkingLot?.name || '万达广场停车场'}
        </Text>
        <Text className={styles.screenTime}>{currentTime}</Text>
      </View>

      <View className={styles.quickGrid}>
        {quickActions.map(action => (
          <View
            key={action.key}
            className={styles.quickItem}
            onClick={() => handleQuickAction(action.key)}
          >
            <View className={classnames(styles.quickIcon, styles[action.color])}>
              <Text>{action.icon}</Text>
            </View>
            <Text className={styles.quickText}>{action.text}</Text>
          </View>
        ))}
      </View>

      {currentParking && (
        <>
          <Text className={styles.sectionTitle}>当前停车</Text>
          <View className={styles.currentParking}>
            <View className={styles.currentHeader}>
              <Text className={styles.currentTitle}>正在停车中</Text>
              <Text className={styles.currentTitle}>
                {currentParking.parkingLot?.name}
              </Text>
            </View>
            <Text className={styles.currentPlate}>{currentParking.plateNumber}</Text>
            <View className={styles.currentInfo}>
              <View className={styles.currentInfoItem}>
                <Text className={styles.currentInfoLabel}>入场时间</Text>
                <Text className={styles.currentInfoValue}>
                  {dayjs(currentParking.entryTime).format('HH:mm')}
                </Text>
              </View>
              <View className={styles.currentInfoItem}>
                <Text className={styles.currentInfoLabel}>已停时长</Text>
                <Text className={styles.currentInfoValue}>
                  {calculateDuration(currentParking.entryTime)}
                </Text>
              </View>
              <View className={classnames(styles.currentInfoItem, styles.currentFee)}>
                <Text className={styles.currentInfoLabel}>当前费用</Text>
                <Text className={styles.currentInfoValue}>
                  {currentParking.isMonthly ? '月租免费' : `¥${currentParking.amount}`}
                </Text>
              </View>
            </View>
            <Button
              className={styles.payBtn}
              onClick={() => Taro.switchTab({ url: '/pages/payment/index' })}
            >
              立即缴费
            </Button>
          </View>
        </>
      )}

      <Text className={styles.sectionTitle}>停车场列表</Text>
      <View className={styles.parkingList}>
        {parkingLots.length === 0 ? (
          <View className={styles.emptyState}>
            <Text className={styles.emptyIcon}>🚧</Text>
            <Text className={styles.emptyText}>暂无停车场信息</Text>
          </View>
        ) : (
          parkingLots.map(lot => (
            <ParkingCard
              key={lot.id}
              lot={lot}
              selected={selectedParkingLot?.id === lot.id}
              onClick={() => handleParkingSelect(lot)}
            />
          ))
        )}
      </View>
    </ScrollView>
  )
}

export default HomePage
