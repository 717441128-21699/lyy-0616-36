import { ParkingLot, ParkingSpace, Vehicle, ParkingRecord, Booking, Notification } from '@/types'

export const mockParkingLots: ParkingLot[] = [
  {
    id: 1,
    name: '万达广场停车场',
    address: '北京市朝阳区建国路88号万达广场',
    totalSpaces: 100,
    availableSpaces: 35,
    isFull: false,
    hourlyRate: 5,
    maxDailyRate: 50
  }
]

export const mockParkingSpaces: ParkingSpace[] = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  spaceNumber: `B1-${String(i + 1).padStart(3, '0')}`,
  floorId: 1,
  parkingLotId: 1,
  status: i < 20 ? 'available' : 'occupied',
  type: i % 10 === 0 ? 'vip' : i % 7 === 0 ? 'charging' : i % 5 === 0 ? 'disabled' : 'normal',
  positionX: 50 + (i % 5) * 120,
  positionY: 50 + Math.floor(i / 5) * 120,
  width: 100,
  height: 60
}))

export const mockVehicles: Vehicle[] = [
  {
    id: 1,
    plateNumber: '京A12345',
    ownerName: '张三',
    ownerPhone: '138****8001',
    vehicleType: 'car',
    isMonthly: true
  },
  {
    id: 2,
    plateNumber: '京B67890',
    ownerName: '李四',
    ownerPhone: '138****8002',
    vehicleType: 'car',
    isMonthly: false
  }
]

export const mockParkingRecords: ParkingRecord[] = [
  {
    id: 1,
    plateNumber: '京A12345',
    parkingLotId: 1,
    spaceId: 5,
    entryTime: new Date(Date.now() - 3600000 * 2).toISOString(),
    duration: 120,
    amount: 10,
    paid: true,
    status: 'completed',
    isMonthly: true
  },
  {
    id: 2,
    plateNumber: '京B67890',
    parkingLotId: 1,
    spaceId: 8,
    entryTime: new Date(Date.now() - 3600000 * 3).toISOString(),
    duration: 180,
    amount: 15,
    paid: true,
    status: 'completed',
    isMonthly: false
  }
]

export const mockBookings: Booking[] = [
  {
    id: 1,
    bookingNo: 'BK202401150001',
    plateNumber: '京A12345',
    parkingLotId: 1,
    spaceId: 10,
    spaceNumber: 'B1-010',
    startTime: new Date(Date.now() + 3600000).toISOString(),
    endTime: new Date(Date.now() + 3600000 * 3).toISOString(),
    status: 'paid',
    amount: 15,
    paid: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    bookingNo: 'BK202401150002',
    plateNumber: '京B67890',
    parkingLotId: 1,
    spaceId: 15,
    spaceNumber: 'B1-015',
    startTime: new Date(Date.now() + 3600000 * 5).toISOString(),
    endTime: new Date(Date.now() + 3600000 * 8).toISOString(),
    status: 'pending',
    amount: 20,
    paid: false,
    createdAt: new Date().toISOString()
  }
]

export const mockNotifications: Notification[] = [
  {
    id: 1,
    type: 'overnight',
    title: '过夜停车提醒',
    content: '您的车辆 京A12345 已停车超过 12 小时，请注意及时续费或离场。',
    read: false,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    plateNumber: '京A12345'
  },
  {
    id: 2,
    type: 'entry',
    title: '入场通知',
    content: '您的车辆 京A12345 已进入万达广场停车场，祝您停车愉快。',
    read: true,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    plateNumber: '京A12345'
  },
  {
    id: 3,
    type: 'system',
    title: '系统通知',
    content: '万达广场停车场将于本周末进行系统维护，期间可能暂停预订服务，敬请谅解。',
    read: true,
    createdAt: new Date(Date.now() - 86400000).toISOString()
  }
]
