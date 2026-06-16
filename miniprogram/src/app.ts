import { Component, PropsWithChildren } from 'react'
import Taro from '@tarojs/taro'
import './app.scss'

class App extends Component<PropsWithChildren> {
  componentDidMount() {
    console.log('[App] 小程序启动')
    const token = Taro.getStorageSync('token')
    if (token) {
      console.log('[App] 已检测到用户登录状态')
    }
  }

  componentDidShow() {}

  componentDidHide() {}

  render() {
    return this.props.children
  }
}

export default App
