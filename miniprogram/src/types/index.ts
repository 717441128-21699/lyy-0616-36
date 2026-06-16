export interface ParkingLot {
  id: number
  name: string
  address: string
  totalSpaces: number
  availableSpaces: number
  isFull: boolean
  hourlyRate: number
  maxDailyRate: number
}

export interface ParkingSpace {
  id: number
  spaceNumber: string
  floorId: number
  parkingLotId: number
  status: 'available' | 'occupied' | 'booked' | 'maintenance'
  type: 'normal' | 'disabled' | 'vip' | 'charging'
  positionX: number
  positionY: number
  width: number
  height: number
}

export interface Vehicle {
  id: number
  plateNumber: string
  ownerName?: string
  ownerPhone?: string
  vehicleType?: string
  isMonthly?: boolean
}

export interface ParkingRecord {
  id: number
  plateNumber: string
  parkingLotId: number
  spaceId?: number
  entryTime: string
  exitTime?: string
  duration?: number
  amount?: number
  paid: boolean
  status: 'parking' | 'paid' | 'completed'
  isMonthly: boolean
}

export interface Booking {
  id: number
  bookingNo: string
  plateNumber: string
  parkingLotId: number
  spaceId: number
  spaceNumber?: string
  startTime: string
  endTime: string
  status: 'pending' | 'paid' | 'checked_in' | 'cancelled'
  amount: number
  paid: boolean
  createdAt: string
}

export interface MonthlySubscription {
  id: number
  plateNumber: string
  parkingLotId: number
  startDate: string
  endDate: string
  amount: number
  status: 'active' | 'expired' | 'pending'
}

export interface Notification {
  id: number
  type: 'overnight' | 'entry' | 'exit' | 'system'
  title: string
  content: string
  read: boolean
  createdAt: string
  plateNumber?: string
}

export interface FeeInfo {
  id: number
  plateNumber: string
  entryTime: string
  exitTime: string
  duration: number
  amount: number
  isMonthly: boolean
  parkingLot?: { name: string }
  parkingSpace?: { spaceNumber: string }
}
