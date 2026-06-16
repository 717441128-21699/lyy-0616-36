import React, { useEffect, useCallback } from 'react'
import { View, Text, ScrollView, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import styles from './index.module.scss'
import { useParkingStore } from '@/store/useParkingStore'
import VehicleCard from '@/components/VehicleCard'

const VehiclePage: React.FC = () => {
  const { vehicles, fetchVehicles, addVehicle, deleteVehicle } = useParkingStore()

  const loadData = useCallback(async () => {
    try {
      await fetchVehicles()
    } catch (err) {
      console.error('[Vehicle] 加载数据失败', err)
    }
  }, [fetchVehicles])

  useEffect(() => {
    loadData()
  }, [loadData])

  const onPullDownRefresh = async () => {
    await loadData()
    Taro.stopPullDownRefresh()
  }

  useEffect(() => {
    Taro.eventCenter.on('onPullDownRefresh', onPullDownRefresh)
    return () => {
      Taro.eventCenter.off('onPullDownRefresh', onPullDownRefresh)
    }
  }, [onPullDownRefresh])

  const handleAddVehicle = async () => {
    try {
      const res = await Taro.showModal({
        title: '添加车辆',
        editable: true,
        placeholderText: '请输入车牌号（如：京A12345）',
        confirmText: '添加'
      })

      if (!res.confirm || !res.content) return

      const plateNumber = res.content.toUpperCase().replace(/\s/g, '')
      if (!/^[\u4e00-\u9fa5]{1}[A-Z]{1}[A-Z0-9]{5,6}$/.test(plateNumber)) {
        Taro.showToast({ title: '车牌号格式不正确', icon: 'none' })
        return
      }

      await addVehicle({
        plateNumber,
        ownerName: '车主',
        openid: 'wx_user_001'
      })

      Taro.showToast({ title: '添加成功', icon: 'success' })
    } catch (err) {
      console.error('[Vehicle] 添加车辆失败', err)
      Taro.showToast({ title: '添加失败', icon: 'none' })
    }
  }

  const handleDeleteVehicle = async (id: number, plateNumber: string) => {
    try {
      const res = await Taro.showModal({
        title: '删除车辆',
        content: `确定要删除车辆 ${plateNumber} 吗？`,
        confirmColor: '#F53F3F'
      })
      if (!res.confirm) return

      await deleteVehicle(id)
      Taro.showToast({ title: '删除成功', icon: 'success' })
    } catch (err) {
      console.error('[Vehicle] 删除车辆失败', err)
      Taro.showToast({ title: '删除失败', icon: 'none' })
    }
  }

  return (
    <ScrollView scrollY className={styles.pageContainer}>
      <Text className={styles.sectionTitle}>我的车辆</Text>
      
      {vehicles.length === 0 ? (
        <View className={styles.emptyState}>
          <Text className={styles.emptyIcon}>🚗</Text>
          <Text className={styles.emptyText}>暂无绑定车辆</Text>
          <Text className={styles.emptyDesc}>添加车辆后可享受快捷停车服务</Text>
        </View>
      ) : (
        <View className={styles.vehicleList}>
          {vehicles.map(vehicle => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              onDelete={() => handleDeleteVehicle(vehicle.id, vehicle.plateNumber)}
            />
          ))}
        </View>
      )}

      <Button className={styles.addBtn} onClick={handleAddVehicle}>
        + 添加车辆
      </Button>
    </ScrollView>
  )
}

export default VehiclePage
