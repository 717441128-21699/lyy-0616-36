import { create } from 'zustand'
import Taro from '@tarojs/taro'
import { ParkingLot, ParkingSpace, Vehicle, Booking, Notification, FeeInfo } from '@/types'
import { mockParkingLots, mockParkingSpaces, mockVehicles, mockBookings, mockNotifications } from '@/data/mock'

interface ParkingState {
  token: string
  openid: string
  parkingLots: ParkingLot[]
  vehicles: Vehicle[]
  bookings: Booking[]
  notifications: Notification[]
  currentParking: FeeInfo | null
  selectedParkingLot: ParkingLot | null
  selectedVehicle: Vehicle | null
  availableSpaces: ParkingSpace[]
  isLoading: boolean
  
  setToken: (token: string) => void
  setOpenid: (openid: string) => void
  setSelectedParkingLot: (lot: ParkingLot) => void
  setSelectedVehicle: (vehicle: Vehicle) => void
  fetchParkingLots: () => Promise<void>
  fetchVehicles: () => Promise<void>
  fetchBookings: () => Promise<void>
  fetchCurrentParking: (plateNumber: string) => Promise<void>
  fetchNotifications: () => Promise<void>
  fetchAvailableSpaces: (startTime: string, endTime: string) => Promise<void>
  addVehicle: (vehicle: Partial<Vehicle>) => Promise<void>
  deleteVehicle: (id: number) => Promise<void>
  createBooking: (data: any) => Promise<void>
  payBooking: (id: number) => Promise<void>
  cancelBooking: (id: number) => Promise<void>
  logout: () => void
}

const mockOpenid = 'wx_user_001'

export const useParkingStore = create<ParkingState>((set, get) => ({
  token: Taro.getStorageSync('token') || '',
  openid: Taro.getStorageSync('openid') || mockOpenid,
  parkingLots: [],
  vehicles: [],
  bookings: [],
  notifications: [],
  currentParking: null,
  selectedParkingLot: null,
  selectedVehicle: null,
  availableSpaces: [],
  isLoading: false,

  setToken: (token) => {
    set({ token })
    Taro.setStorageSync('token', token)
  },

  setOpenid: (openid) => {
    set({ openid })
    Taro.setStorageSync('openid', openid)
  },

  setSelectedParkingLot: (lot) => set({ selectedParkingLot: lot }),
  setSelectedVehicle: (vehicle) => set({ selectedVehicle: vehicle }),

  fetchParkingLots: async () => {
    set({ isLoading: true })
    await new Promise(resolve => setTimeout(resolve, 500))
    set({ parkingLots: mockParkingLots, selectedParkingLot: mockParkingLots[0], isLoading: false })
  },

  fetchVehicles: async () => {
    set({ isLoading: true })
    await new Promise(resolve => setTimeout(resolve, 300))
    set({ vehicles: mockVehicles, selectedVehicle: mockVehicles[0], isLoading: false })
  },

  fetchBookings: async () => {
    set({ isLoading: true })
    await new Promise(resolve => setTimeout(resolve, 300))
    set({ bookings: mockBookings, isLoading: false })
  },

  fetchCurrentParking: async (plateNumber) => {
    set({ isLoading: true })
    await new Promise(resolve => setTimeout(resolve, 300))
    const current = {
      id: 1,
      plateNumber,
      entryTime: new Date(Date.now() - 3600000 * 2).toISOString(),
      exitTime: new Date().toISOString(),
      duration: 125,
      amount: 15,
      isMonthly: false,
      parkingLot: { name: '万达广场停车场' },
      parkingSpace: { spaceNumber: 'B1-005' }
    }
    set({ currentParking: current, isLoading: false })
  },

  fetchNotifications: async () => {
    set({ isLoading: true })
    await new Promise(resolve => setTimeout(resolve, 300))
    set({ notifications: mockNotifications, isLoading: false })
  },

  fetchAvailableSpaces: async (startTime, endTime) => {
    set({ isLoading: true })
    await new Promise(resolve => setTimeout(resolve, 500))
    const available = mockParkingSpaces.filter(s => s.status === 'available')
    set({ availableSpaces: available.slice(0, 15), isLoading: false })
  },

  addVehicle: async (vehicle) => {
    set({ isLoading: true })
    await new Promise(resolve => setTimeout(resolve, 500))
    const newVehicle = {
      ...vehicle,
      id: Date.now(),
      isMonthly: false
    } as Vehicle
    set(state => ({
      vehicles: [...state.vehicles, newVehicle],
      isLoading: false
    }))
  },

  deleteVehicle: async (id) => {
    set(state => ({
      vehicles: state.vehicles.filter(v => v.id !== id)
    }))
  },

  createBooking: async (data) => {
    set({ isLoading: true })
    await new Promise(resolve => setTimeout(resolve, 800))
    const newBooking: Booking = {
      id: Date.now(),
      bookingNo: `BK${Date.now().toString(36).toUpperCase()}`,
      plateNumber: data.plateNumber,
      parkingLotId: data.parkingLotId,
      spaceId: data.spaceId,
      spaceNumber: get().availableSpaces.find(s => s.id === data.spaceId)?.spaceNumber,
      startTime: data.startTime,
      endTime: data.endTime,
      status: 'pending',
      amount: 15,
      paid: false,
      createdAt: new Date().toISOString()
    }
    set(state => ({
      bookings: [newBooking, ...state.bookings],
      isLoading: false
    }))
  },

  payBooking: async (id) => {
    set(state => ({
      bookings: state.bookings.map(b => 
        b.id === id ? { ...b, status: 'paid', paid: true } : b
      )
    }))
  },

  cancelBooking: async (id) => {
    set(state => ({
      bookings: state.bookings.map(b => 
        b.id === id ? { ...b, status: 'cancelled' } : b
      )
    }))
  },

  logout: () => {
    set({ token: '', openid: '' })
    Taro.removeStorageSync('token')
    Taro.removeStorageSync('openid')
  }
}))
