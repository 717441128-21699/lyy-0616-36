import { request } from '@/utils/request'
import { ParkingLot, ParkingSpace, Vehicle, ParkingRecord, Booking, MonthlySubscription, Notification, FeeInfo } from '@/types'

export const parkingApi = {
  getParkingLots: () => request<ParkingLot[]>({
    url: '/miniprogram/parking-lots',
    method: 'GET'
  }),

  getAvailableSpaces: (parkingLotId: number, startTime: string, endTime: string) => request<ParkingSpace[]>({
    url: `/booking/available?parkingLotId=${parkingLotId}&startTime=${startTime}&endTime=${endTime}`,
    method: 'GET'
  }),

  getCurrentParking: (plateNumber: string) => request<FeeInfo>({
    url: `/miniprogram/parking/current?plateNumber=${plateNumber}`,
    method: 'GET'
  }),

  getParkingHistory: (plateNumber: string, page = 1, pageSize = 20) => request<{ list: ParkingRecord[], total: number }>({
    url: `/miniprogram/parking/history?plateNumber=${plateNumber}&page=${page}&pageSize=${pageSize}`,
    method: 'GET'
  })
}

export const vehicleApi = {
  getVehicles: (openid: string) => request<Vehicle[]>({
    url: `/miniprogram/vehicles?openid=${openid}`,
    method: 'GET'
  }),

  addVehicle: (data: Partial<Vehicle> & { openid: string }) => request<Vehicle>({
    url: '/miniprogram/vehicles',
    method: 'POST',
    data
  }),

  deleteVehicle: (id: number, openid: string) => request<void>({
    url: `/miniprogram/vehicles/${id}`,
    method: 'DELETE',
    data: { openid }
  })
}

export const bookingApi = {
  createBooking: (data: {
    openid: string
    plateNumber: string
    parkingLotId: number
    spaceId: number
    startTime: string
    endTime: string
  }) => request<Booking>({
    url: '/booking',
    method: 'POST',
    data
  }),

  getBookings: (openid: string, status?: string) => request<{ list: Booking[], total: number }>({
    url: `/booking?openid=${openid}${status ? `&status=${status}` : ''}`,
    method: 'GET'
  }),

  payBooking: (id: number) => request<void>({
    url: `/booking/${id}/pay`,
    method: 'POST'
  }),

  cancelBooking: (id: number) => request<void>({
    url: `/booking/${id}/cancel`,
    method: 'POST'
  })
}

export const paymentApi = {
  queryFee: (plateNumber: string, parkingLotId: number) => request<FeeInfo>({
    url: '/records/query-fee',
    method: 'POST',
    data: { plateNumber, parkingLotId }
  }),

  payFee: (recordId: number, paymentMethod: string = 'wechat') => request<{
    id: number
    amount: number
    paid: boolean
    gateOpen: boolean
  }>({
    url: '/records/pay',
    method: 'POST',
    data: { recordId, paymentMethod }
  })
}

export const monthlyApi = {
  checkMonthly: (plateNumber: string, parkingLotId: number) => request<{
    isMonthly: boolean
    subscription?: MonthlySubscription
  }>({
    url: `/monthly/check/${plateNumber}?parkingLotId=${parkingLotId}`,
    method: 'GET'
  })
}

export const notificationApi = {
  getNotifications: (openid: string, plateNumber?: string, unreadOnly?: boolean) => request<{ list: Notification[], total: number }>({
    url: `/miniprogram/notifications?openid=${openid}${plateNumber ? `&plateNumber=${plateNumber}` : ''}${unreadOnly ? '&unreadOnly=true' : ''}`,
    method: 'GET'
  }),

  markAsRead: (id: number) => request<void>({
    url: `/miniprogram/notifications/${id}/read`,
    method: 'POST'
  })
}

export const authApi = {
  login: (data: { code?: string, openid?: string, phone?: string, nickname?: string }) => request<{
    token: string
    openid: string
  }>({
    url: '/miniprogram/login',
    method: 'POST',
    data,
    needToken: false
  })
}
