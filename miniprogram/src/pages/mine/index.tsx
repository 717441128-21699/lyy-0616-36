import React, { useState, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import classnames from 'classnames'
import styles from './index.module.scss'
import { useParkingStore } from '@/store/useParkingStore'
import VehicleCard from '@/components/VehicleCard'
import { Notification } from '@/types'

const MinePage: React.FC = () => {
  const {
    vehicles,
    notifications,
    fetchVehicles,
    fetchNotifications,
    addVehicle,
    deleteVehicle,
    logout
  } = useParkingStore()

  const [userInfo, setUserInfo] = useState({
    nickname: '停车用户',
    phone: '138****8001',
    isMonthly: true
  })

  const [unreadCount, setUnreadCount] = useState(0)

  const loadData = useCallback(async () => {
    try {
      await Promise.all([
        fetchVehicles(),
        fetchNotifications()
      ])
    } catch (err) {
      console.error('[Mine] 加载数据失败', err)
    }
  }, [fetchVehicles, fetchNotifications])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    const unread = notifications.filter((n: Notification) => !n.read).length
    setUnreadCount(unread)
  }, [notifications])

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

  const handleMenuClick = (key: string) => {
    console.log('[Mine] 点击菜单:', key)
    switch (key) {
      case 'vehicle':
        Taro.navigateTo({ url: '/pages/vehicle/index' })
        break
      case 'monthly':
        Taro.showToast({ title: '月租管理功能开发中', icon: 'none' })
        break
      case 'message':
        Taro.navigateTo({ url: '/pages/messages/index' })
        break
      case 'help':
        Taro.showToast({ title: '使用帮助功能开发中', icon: 'none' })
        break
      case 'about':
        Taro.showModal({
          title: '关于我们',
          content: '智慧停车 v1.0.0\n\n智能停车场管理系统，为您提供便捷的停车体验。\n\n客服热线：400-888-8888',
          showCancel: false
        })
        break
    }
  }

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
      console.error('[Mine] 添加车辆失败', err)
      Taro.showToast({ title: '添加失败', icon: 'none' }
      )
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
      console.error('[Mine] 删除车辆失败', err)
      Taro.showToast({ title: '删除失败', icon: 'none' })
    }
  }

  const handleLogout = async () => {
    try {
      const res = await Taro.showModal({
        title: '退出登录',
        content: '确定要退出登录吗？',
        confirmColor: '#F53F3F'
      })
      if (!res.confirm) return

      logout()
      Taro.showToast({ title: '已退出登录', icon: 'success' })
    } catch (e) {}
  }

  const menuItems = [
    { key: 'vehicle', icon: '🚗', text: '我的车辆', color: 'vehicle' },
    { key: 'monthly', icon: '📅', text: '月租管理', color: 'monthly' },
    { key: 'message', icon: '🔔', text: '消息中心', color: 'message', badge: unreadCount },
    { key: 'help', icon: '❓', text: '使用帮助', color: 'help' },
    { key: 'about', icon: 'ℹ️', text: '关于我们', color: 'about' }
  ]

  return (
    <ScrollView scrollY className={styles.pageContainer}>
      <View className={styles.userCard}>
        <View className={styles.userInfo}>
          <View className={styles.avatar}>
            <Text>👤</Text>
          </View>
          <View className={styles.userDetail}>
            <Text className={styles.userName}>{userInfo.nickname}</Text>
            <Text className={styles.userPhone}>{userInfo.phone}</Text>
            {userInfo.isMonthly && (
              <View className={styles.monthlyBadge}>
                <Text>⭐ VIP月租会员</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {userInfo.isMonthly && (
        <View className={styles.monthlyCard}>
          <View className={styles.monthlyHeader}>
            <Text className={styles.monthlyTitle}>月租套餐</Text>
            <View className={styles.monthlyStatus}>
              <Text>生效中</Text>
            </View>
          </View>
          <View className={styles.monthlyInfo}>
            <View className={styles.monthlyItem}>
              <Text className={styles.monthlyLabel}>开始时间</Text>
              <Text className={styles.monthlyValue}>2024-01-01</Text>
            </View>
            <View className={styles.monthlyItem}>
              <Text className={styles.monthlyLabel}>到期时间</Text>
              <Text className={styles.monthlyValue}>2024-12-31</Text>
            </View>
            <View className={styles.monthlyItem}>
              <Text className={styles.monthlyLabel}>剩余天数</Text>
              <Text className={styles.monthlyValue}>350天</Text>
            </View>
          </View>
        </View>
      )}

      <View className={styles.menuList}>
        {menuItems.map(item => (
          <View
            key={item.key}
            className={styles.menuItem}
            onClick={() => handleMenuClick(item.key)}
          >
            <View className={classnames(styles.menuIcon, styles[item.color])}>
              <Text>{item.icon}</Text>
            </View>
            <View className={styles.menuContent}>
              <Text className={styles.menuText}>{item.text}</Text>
              <View style={{ display: 'flex', alignItems: 'center' }}>
                {item.badge && item.badge > 0 && (
                  <View className={styles.badge}>
                    <Text>{item.badge > 99 ? '99+' : item.badge}</Text>
                  </View>
                )}
                <Text className={styles.menuArrow}>›</Text>
              </View>
            </View>
          </View>
        ))}
      </View>

      <Text className={styles.sectionTitle}>我的车辆</Text>
      <View className={styles.vehicleList}>
        {vehicles.length === 0 ? (
          <View className={styles.emptyState}>
            <Text className={styles.emptyIcon}>🚗</Text>
            <Text className={styles.emptyText}>暂无绑定车辆</Text>
          </View>
        ) : (
          vehicles.map(vehicle => (
            <VehicleCard
              key={vehicle.id}
              vehicle={vehicle}
              onDelete={() => handleDeleteVehicle(vehicle.id, vehicle.plateNumber)}
            />
          ))
        )}
      </View>

      <Button className={styles.addBtn} onClick={handleAddVehicle}>
        + 添加车辆
      </Button>

      <Button className={styles.logoutBtn} onClick={handleLogout}>
        退出登录
      </Button>
    </ScrollView>
  )
}

export default MinePage
