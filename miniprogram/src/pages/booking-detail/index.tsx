import React from 'react'
import { View, Text } from '@tarojs/components'
import styles from './index.module.scss'

const BookingDetailPage: React.FC = () => {
  return (
    <View className={styles.pageContainer}>
      <Text className={styles.icon}>📋</Text>
      <Text className={styles.title}>预订详情</Text>
      <Text className={styles.desc}>功能正在开发中...</Text>
    </View>
  )
}

export default BookingDetailPage
