import React, { useState, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, Button, Input } from '@tarojs/components'
import Taro from '@tarojs/taro'
import classnames from 'classnames'
import dayjs from 'dayjs'
import styles from './index.module.scss'
import { useParkingStore } from '@/store/useParkingStore'
import { FeeInfo, ParkingRecord } from '@/types'

const PaymentPage: React.FC = () => {
  const {
    vehicles,
    selectedVehicle,
    currentParking,
    isLoading,
    fetchVehicles,
    fetchCurrentParking,
    setSelectedVehicle
  } = useParkingStore()

  const [plateInput, setPlateInput] = useState('')
  const [feeInfo, setFeeInfo] = useState<FeeInfo | null>(null)
  const [historyRecords, setHistoryRecords] = useState<ParkingRecord[]>([])
  const [paying, setPaying] = useState(false)

  const loadData = useCallback(async () => {
    try {
      await fetchVehicles()
    } catch (err) {
      console.error('[Payment] 加载数据失败', err)
    }
  }, [fetchVehicles])

  useEffect(() => {
    loadData()
  }, [loadData])

  const onPullDownRefresh = async () => {
    await loadData()
    if (feeInfo) {
      await handleQueryFee()
    }
    Taro.stopPullDownRefresh()
  }

  useEffect(() => {
    Taro.eventCenter.on('onPullDownRefresh', onPullDownRefresh)
    return () => {
      Taro.eventCenter.off('onPullDownRefresh', onPullDownRefresh)
    }
  }, [onPullDownRefresh, loadData, feeInfo])

  const handleVehicleSelect = (vehicle: any) => {
    setSelectedVehicle(vehicle)
    setPlateInput(vehicle.plateNumber)
  }

  const handleQueryFee = async () => {
    const plate = plateInput || selectedVehicle?.plateNumber
    if (!plate) {
      Taro.showToast({ title: '请输入车牌号', icon: 'none' })
      return
    }

    try {
      await fetchCurrentParking(plate)
      if (currentParking) {
        setFeeInfo(currentParking)
      } else {
        setFeeInfo(null)
        Taro.showToast({ title: '未找到停车记录', icon: 'none' })
      }
    } catch (err) {
      console.error('[Payment] 查询费用失败', err)
      Taro.showToast({ title: '查询失败', icon: 'none' })
    }
  }

  const handlePay = async () => {
    if (!feeInfo) return

    if (feeInfo.isMonthly) {
      Taro.showToast({ title: '月租车辆免费出场', icon: 'success' })
      return
    }

    try {
      const res = await Taro.showModal({
        title: '支付确认',
        content: `支付金额: ¥${feeInfo.amount}\n车牌号: ${feeInfo.plateNumber}`,
        confirmText: '确认支付'
      })

      if (!res.confirm) return

      setPaying(true)
      await new Promise(resolve => setTimeout(resolve, 1500))

      Taro.showToast({ title: '支付成功', icon: 'success' })
      Taro.showModal({
        title: '闸机已开启',
        content: '请在15分钟内出场，祝您一路顺风！',
        showCancel: false
      })

      setFeeInfo(null)
      setPaying(false)
    } catch (err) {
      console.error('[Payment] 支付失败', err)
      Taro.showToast({ title: '支付失败', icon: 'none' })
      setPaying(false)
    }
  }

  const calculateDuration = (entryTime: string, exitTime?: string) => {
    const end = exitTime ? dayjs(exitTime) : dayjs()
    const minutes = end.diff(dayjs(entryTime), 'minute')
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}小时${mins}分钟`
  }

  const getStatusText = (status: string) => {
    const map: Record<string, string> = {
      parking: '停车中',
      paid: '已支付',
      completed: '已完成'
    }
    return map[status] || status
  }

  useEffect(() => {
    const mockRecords: ParkingRecord[] = [
      {
        id: 1,
        plateNumber: '京A12345',
        parkingLotId: 1,
        entryTime: dayjs().subtract(3, 'day').toISOString(),
        exitTime: dayjs().subtract(3, 'day').add(2, 'hour').toISOString(),
        duration: 120,
        amount: 10,
        paid: true,
        status: 'completed',
        isMonthly: false
      },
      {
        id: 2,
        plateNumber: '京B67890',
        parkingLotId: 1,
        entryTime: dayjs().subtract(1, 'day').toISOString(),
        exitTime: dayjs().subtract(1, 'day').add(3, 'hour').toISOString(),
        duration: 180,
        amount: 15,
        paid: true,
        status: 'completed',
        isMonthly: false
      }
    ]
    setHistoryRecords(mockRecords)
  }, [])

  return (
    <ScrollView scrollY className={styles.pageContainer}>
      <View className={styles.vehicleSelector}>
        <Text className={styles.selectorTitle}>选择车辆</Text>
        <View className={styles.vehicleInput}>
          <View className={styles.inputField}>
            <Input
              className={styles.input}
              placeholder='请输入车牌号'
              value={plateInput}
              onInput={(e) => setPlateInput(e.detail.value)}
            />
          </View>
          <Button
            className={styles.queryBtn}
            onClick={handleQueryFee}
            loading={isLoading}
          >
            查询
          </Button>
        </View>
        <View className={styles.vehicleList}>
          {vehicles.map(v => (
            <View
              key={v.id}
              className={classnames(styles.vehicleTag, selectedVehicle?.id === v.id && styles.active)}
              onClick={() => handleVehicleSelect(v)}
            >
              <Text className={styles.tagText}>{v.plateNumber}</Text>
              {v.isMonthly && <Text className={styles.tagText}>（月租）</Text>}
            </View>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View className={styles.loading}>查询中...</View>
      ) : feeInfo ? (
        <View className={styles.feeCard}>
          <View className={styles.feeHeader}>
            <Text className={styles.feeTitle}>停车费用</Text>
            {feeInfo.isMonthly && (
              <View className={styles.monthlyTag}>
                <Text>月租车辆</Text>
              </View>
            )}
          </View>
          <Text className={styles.feePlate}>{feeInfo.plateNumber}</Text>
          <View className={styles.feeInfo}>
            <View className={styles.feeInfoItem}>
              <Text className={styles.feeInfoLabel}>入场时间</Text>
              <Text className={styles.feeInfoValue}>
                {dayjs(feeInfo.entryTime).format('HH:mm')}
              </Text>
            </View>
            <View className={styles.feeInfoItem}>
              <Text className={styles.feeInfoLabel}>停车时长</Text>
              <Text className={styles.feeInfoValue}>
                {calculateDuration(feeInfo.entryTime, feeInfo.exitTime)}
              </Text>
            </View>
          </View>
          <View className={styles.feeAmount}>
            <Text className={styles.amountLabel}>应付金额</Text>
            <Text className={classnames(styles.amountValue, feeInfo.isMonthly && styles.free)}>
              {feeInfo.isMonthly ? '¥0.00' : `¥${feeInfo.amount.toFixed(2)}`}
            </Text>
            {feeInfo.isMonthly && (
              <Text className={styles.freeText}>月租车辆，免费出场</Text>
            )}
          </View>
        </View>
      ) : null}

      <View className={styles.sectionHeader}>
        <Text className={styles.sectionTitle}>支付记录</Text>
      </View>
      <View className={styles.recordList}>
        {historyRecords.length === 0 ? (
          <View className={styles.emptyState}>
            <Text className={styles.emptyIcon}>📋</Text>
            <Text className={styles.emptyText}>暂无支付记录</Text>
          </View>
        ) : (
          historyRecords.map(record => (
            <View key={record.id} className={styles.recordCard}>
              <View className={styles.recordHeader}>
                <Text className={styles.recordPlate}>{record.plateNumber}</Text>
                <Text className={classnames(styles.recordStatus, styles[record.status])}>
                  {getStatusText(record.status)}
                </Text>
              </View>
              <View className={styles.recordInfo}>
                <Text className={styles.recordLabel}>入场时间</Text>
                <Text className={styles.recordValue}>
                  {dayjs(record.entryTime).format('MM-DD HH:mm')}
                </Text>
              </View>
              <View className={styles.recordInfo}>
                <Text className={styles.recordLabel}>出场时间</Text>
                <Text className={styles.recordValue}>
                  {record.exitTime ? dayjs(record.exitTime).format('MM-DD HH:mm') : '-'}
                </Text>
              </View>
              <View className={styles.recordInfo}>
                <Text className={styles.recordLabel}>停车时长</Text>
                <Text className={styles.recordValue}>{record.duration}分钟</Text>
              </View>
              <View className={styles.recordInfo}>
                <Text className={styles.recordLabel}>支付金额</Text>
                <Text className={styles.recordAmount}>
                  {record.isMonthly ? '月租免费' : `¥${record.amount}`}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      {feeInfo && (
        <View className={styles.payFooter}>
          <Button
            className={styles.payBtn}
            onClick={handlePay}
            loading={paying}
            disabled={paying}
          >
            {feeInfo.isMonthly ? '免费出场' : `立即支付 ¥${feeInfo.amount}`}
          </Button>
        </View>
      )}
    </ScrollView>
  )
}

export default PaymentPage
