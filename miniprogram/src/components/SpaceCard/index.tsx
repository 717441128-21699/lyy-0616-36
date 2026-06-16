import React from 'react'
import { View, Text } from '@tarojs/components'
import classnames from 'classnames'
import styles from './index.module.scss'
import { ParkingSpace } from '@/types'

interface SpaceCardProps {
  space: ParkingSpace
  onClick?: () => void
  selected?: boolean
  showDetails?: boolean
}

const SpaceCard: React.FC<SpaceCardProps> = ({ space, onClick, selected, showDetails = true }) => {
  const getStatusColor = () => {
    switch (space.status) {
      case 'available': return 'available'
      case 'occupied': return 'occupied'
      case 'booked': return 'booked'
      case 'maintenance': return 'maintenance'
      default: return 'available'
    }
  }

  const getStatusText = () => {
    switch (space.status) {
      case 'available': return '空闲'
      case 'occupied': return '已停'
      case 'booked': return '已预订'
      case 'maintenance': return '维护中'
      default: return space.status
    }
  }

  const getTypeText = () => {
    switch (space.type) {
      case 'normal': return '普通'
      case 'disabled': return '无障碍'
      case 'vip': return 'VIP'
      case 'charging': return '充电'
      default: return space.type
    }
  }

  return (
    <View
      className={classnames(styles.card, selected && styles.selected, styles[getStatusColor()])}
      onClick={onClick}
    >
      <View className={styles.header}>
        <Text className={styles.spaceNumber}>{space.spaceNumber}</Text>
        <View className={classnames(styles.statusBadge, styles[getStatusColor()])}>
          <Text className={styles.statusText}>{getStatusText()}</Text>
        </View>
      </View>
      {showDetails && (
        <View className={styles.details}>
          <View className={styles.typeTag}>
            <Text className={styles.typeText}>{getTypeText()}</Text>
          </View>
        </View>
      )}
    </View>
  )
}

export default SpaceCard
