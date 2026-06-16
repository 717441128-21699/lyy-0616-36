import React from 'react'
import { View, Text, Button } from '@tarojs/components'
import classnames from 'classnames'
import styles from './index.module.scss'
import { Vehicle } from '@/types'

interface VehicleCardProps {
  vehicle: Vehicle
  onClick?: () => void
  onDelete?: () => void
  selected?: boolean
  showDelete?: boolean
}

const VehicleCard: React.FC<VehicleCardProps> = ({ vehicle, onClick, onDelete, selected, showDelete = true }) => {
  return (
    <View
      className={classnames(styles.card, selected && styles.selected)}
      onClick={onClick}
    >
      <View className={styles.header}>
        <View className={styles.plateWrapper}>
          <Text className={styles.plateNumber}>{vehicle.plateNumber}</Text>
        </View>
        {vehicle.isMonthly && (
          <View className={styles.monthlyTag}>
            <Text className={styles.monthlyText}>月租</Text>
          </View>
        )}
      </View>
      <View className={styles.info}>
        {vehicle.ownerName && (
          <View className={styles.infoRow}>
            <Text className={styles.infoLabel}>车主：</Text>
            <Text className={styles.infoValue}>{vehicle.ownerName}</Text>
          </View>
        )}
        {vehicle.ownerPhone && (
          <View className={styles.infoRow}>
            <Text className={styles.infoLabel}>电话：</Text>
            <Text className={styles.infoValue}>{vehicle.ownerPhone}</Text>
          </View>
        )}
      </View>
      {showDelete && (
        <View className={styles.actions}>
          <Button
            className={styles.deleteBtn}
            onClick={(e) => {
              e.stopPropagation()
              onDelete?.()
            }}
          >
            删除
          </Button>
        </View>
      )}
    </View>
  )
}

export default VehicleCard
