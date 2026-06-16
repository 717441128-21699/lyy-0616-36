export default defineAppConfig({
  pages: [
    'pages/home/index',
    'pages/booking/index',
    'pages/payment/index',
    'pages/mine/index',
    'pages/booking-detail/index',
    'pages/payment-confirm/index',
    'pages/vehicle/index',
    'pages/messages/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#1677FF',
    navigationBarTitleText: '智慧停车',
    navigationBarTextStyle: 'white'
  },
  tabBar: {
    color: '#86909C',
    selectedColor: '#1677FF',
    backgroundColor: '#FFFFFF',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '首页'
      },
      {
        pagePath: 'pages/booking/index',
        text: '预订'
      },
      {
        pagePath: 'pages/payment/index',
        text: '缴费'
      },
      {
        pagePath: 'pages/mine/index',
        text: '我的'
      }
    ]
  }
})
