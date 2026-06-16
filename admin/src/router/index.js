import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '首页仪表盘' }
      },
      {
        path: 'parking/spaces',
        name: 'ParkingSpaces',
        component: () => import('@/views/Spaces.vue'),
        meta: { title: '车位管理' }
      },
      {
        path: 'parking/floorplan',
        name: 'FloorPlan',
        component: () => import('@/views/FloorPlan.vue'),
        meta: { title: '楼层平面图' }
      },
      {
        path: 'records',
        name: 'Records',
        component: () => import('@/views/Records.vue'),
        meta: { title: '停车记录' }
      },
      {
        path: 'monthly',
        name: 'Monthly',
        component: () => import('@/views/Monthly.vue'),
        meta: { title: '月租管理' }
      },
      {
        path: 'booking',
        name: 'Booking',
        component: () => import('@/views/Booking.vue'),
        meta: { title: '预订管理' }
      },
      {
        path: 'stats/income',
        name: 'IncomeStats',
        component: () => import('@/views/stats/Income.vue'),
        meta: { title: '收入报表' }
      },
      {
        path: 'stats/heatmap',
        name: 'Heatmap',
        component: () => import('@/views/stats/Heatmap.vue'),
        meta: { title: '使用率热力图' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    next('/login')
  } else {
    next()
  }
})

export default router
