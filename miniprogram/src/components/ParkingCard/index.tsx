import React from 'react'
import { View, Text } from '@tarojs/components'
import classnames from 'classnames'
import styles from './index.module.scss'
import { ParkingLot } from '@/types'

interface ParkingCardProps {
  lot: ParkingLot
  onClick?: () => void
  selected?: boolean
}

const ParkingCard: React.FC<ParkingCardProps> = ({ lot, onClick, selected }) => {
  return (
    <View
      className={classnames(styles.card, selected && styles.selected)}
      onClick={onClick}
    >
      <View className={styles.header}>
        <Text className={styles.name}>{lot.name}</Text>
        <View className={classnames(styles.status, lot.isFull ? styles.full : styles.available)}>
          <Text>{lot.isFull ? '已满' : '空闲'}</Text>
        </View>
      </View>
      <View className={styles.address}>
        <Text className={styles.addressText}>{lot.address}</Text>
      </View>
      <View className={styles.info}>
        <View className={styles.infoItem}>
          <Text className={styles.infoValue}>{lot.availableSpaces}</Text>
          <Text className={styles.infoLabel}>空闲车位</Text>
        </View>
        <View className={styles.divider} />
        <View className={styles.infoItem}>
          <Text className={styles.infoValue}>¥{lot.hourlyRate}</Text>
          <Text className={styles.infoLabel}>元/小时</Text>
        </View>
        <View className={styles.divider} />
        <View className={styles.infoItem}>
          <Text className={styles.infoValue}>¥{lot.maxDailyRate}</Text>
          <Text className={styles.infoLabel}>单日封顶</Text>
        </View>
      </View>
    </View>
  )
}

export default ParkingCard
