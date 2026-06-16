import React, { useState, useEffect, useCallback } from 'react'
import { View, Text, ScrollView, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import classnames from 'classnames'
import dayjs from 'dayjs'
import styles from './index.module.scss'
import { useParkingStore } from '@/store/useParkingStore'
import { Notification } from '@/types'

const MessagesPage: React.FC = () => {
  const { notifications, fetchNotifications, markAsRead } = useParkingStore()
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all')
  const [displayMessages, setDisplayMessages] = useState<Notification[]>([])

  const loadData = useCallback(async () => {
    try {
      await fetchNotifications()
    } catch (err) {
      console.error('[Messages] 加载数据失败', err)
    }
  }, [fetchNotifications])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (activeTab === 'all') {
      setDisplayMessages(notifications)
    } else {
      setDisplayMessages(notifications.filter((n: Notification) => !n.read))
    }
  }, [activeTab, notifications])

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

  const handleMessageClick = async (notification: Notification) => {
    if (!notification.read) {
      try {
        await markAsRead(notification.id)
      } catch (err) {
        console.error('[Messages] 标记已读失败', err)
      }
    }

    Taro.showModal({
      title: notification.title,
      content: notification.content,
      showCancel: false
    })
  }

  const handleMarkAllRead = async () => {
    try {
      const unreadMessages = notifications.filter((n: Notification) => !n.read)
      for (const msg of unreadMessages) {
        await markAsRead(msg.id)
      }
      Taro.showToast({ title: '已全部标记为已读', icon: 'success' })
    } catch (err) {
      console.error('[Messages] 全部标记已读失败', err)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    }
  }

  const getTypeIcon = (type: string) => {
    const map: Record<string, string> = {
      overnight: '⏰',
      entry: '🚗',
      exit: '👋',
      system: '📢'
    }
    return map[type] || '📩'
  }

  const getTypeText = (type: string) => {
    const map: Record<string, string> = {
      overnight: '过夜提醒',
      entry: '入场通知',
      exit: '出场通知',
      system: '系统通知'
    }
    return map[type] || '消息通知'
  }

  const formatTime = (time: string) => {
    const now = dayjs()
    const msgTime = dayjs(time)
    const diffMinutes = now.diff(msgTime, 'minute')
    
    if (diffMinutes < 1) return '刚刚'
    if (diffMinutes < 60) return `${diffMinutes}分钟前`
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}小时前`
    if (diffMinutes < 10080) return `${Math.floor(diffMinutes / 1440)}天前`
    return msgTime.format('MM-DD HH:mm')
  }

  const unreadCount = notifications.filter((n: Notification) => !n.read).length

  return (
    <ScrollView scrollY className={styles.pageContainer}>
      <View className={styles.headerRight} style={{ marginBottom: '16rpx', justifyContent: 'flex-end' }}>
        {unreadCount > 0 && (
          <Button className={styles.markAllBtn} onClick={handleMarkAllRead}>
            全部已读
          </Button>
        )}
      </View>

      <View className={styles.tabs}>
        <View
          className={classnames(styles.tabItem, activeTab === 'all' && styles.active)}
          onClick={() => setActiveTab('all')}
        >
          <Text>全部</Text>
        </View>
        <View
          className={classnames(styles.tabItem, activeTab === 'unread' && styles.active)}
          onClick={() => setActiveTab('unread')}
        >
          <Text>未读 {unreadCount > 0 ? `(${unreadCount})` : ''}</Text>
        </View>
      </View>

      <View className={styles.messageList}>
        {displayMessages.length === 0 ? (
          <View className={styles.emptyState}>
            <Text className={styles.emptyIcon}>📭</Text>
            <Text className={styles.emptyText}>
              {activeTab === 'unread' ? '暂无未读消息' : '暂无消息'}
            </Text>
          </View>
        ) : (
          displayMessages.map(notification => (
            <View
              key={notification.id}
              className={classnames(
                styles.messageCard,
                !notification.read && styles.unread,
                styles[notification.type]
              )}
              onClick={() => handleMessageClick(notification)}
            >
              <View className={styles.messageHeader}>
                <View className={styles.messageType}>
                  <Text className={styles.typeIcon}>{getTypeIcon(notification.type)}</Text>
                  <Text className={styles.typeText}>{getTypeText(notification.type)}</Text>
                  {!notification.read && <View className={styles.unreadDot} />}
                </View>
                <Text className={styles.messageTime}>{formatTime(notification.createdAt)}</Text>
              </View>
              <Text className={styles.messageTitle}>{notification.title}</Text>
              <Text className={styles.messageContent}>{notification.content}</Text>
              {notification.plateNumber && (
                <Text className={styles.messagePlate}>{notification.plateNumber}</Text>
              )}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  )
}

export default MessagesPage
