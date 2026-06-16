import Taro from '@tarojs/taro'

const BASE_URL = 'http://localhost:3000/api'

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: any
  header?: any
  needToken?: boolean
}

export const request = async <T = any>(options: RequestOptions): Promise<T> => {
  const { url, method = 'GET', data, header = {}, needToken = true } = options

  const token = Taro.getStorageSync('token')
  
  if (needToken && token) {
    header.Authorization = `Bearer ${token}`
  }

  try {
    console.log('[Request]', method, url, data)
    const res = await Taro.request({
      url: BASE_URL + url,
      method,
      data,
      header,
      timeout: 10000
    })

    console.log('[Response]', url, res.data)

    if (res.statusCode === 401) {
      Taro.removeStorageSync('token')
      Taro.showToast({ title: '请先登录', icon: 'none' })
      throw new Error('未授权')
    }

    if (res.statusCode >= 400) {
      throw new Error(res.data?.message || '请求失败')
    }

    const result = res.data as any
    if (result.code !== 200) {
      throw new Error(result.message || '请求失败')
    }

    return result.data
  } catch (err) {
    console.error('[Request Error]', url, err)
    throw err
  }
}

export default request
