<template>
  <el-container class="layout-container">
    <el-aside width="240px">
      <div class="logo">
        <el-icon size="28" color="#409EFF"><Van /></el-icon>
        <span>停车场管理</span>
      </div>
      <el-menu
        :default-active="$route.path"
        router
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
      >
        <el-menu-item index="/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <span>仪表盘</span>
        </el-menu-item>
        <el-sub-menu index="parking">
          <template #title>
            <el-icon><LocationInformation /></el-icon>
            <span>停车场管理</span>
          </template>
          <el-menu-item index="/parking/floorplan">楼层平面图</el-menu-item>
          <el-menu-item index="/parking/spaces">车位管理</el-menu-item>
        </el-sub-menu>
        <el-menu-item index="/records">
          <el-icon><Tickets /></el-icon>
          <span>停车记录</span>
        </el-menu-item>
        <el-menu-item index="/monthly">
          <el-icon><Wallet /></el-icon>
          <span>月租管理</span>
        </el-menu-item>
        <el-menu-item index="/booking">
          <el-icon><Calendar /></el-icon>
          <span>预订管理</span>
        </el-menu-item>
        <el-sub-menu index="stats">
          <template #title>
            <el-icon><TrendCharts /></el-icon>
            <span>数据统计</span>
          </template>
          <el-menu-item index="/stats/income">收入报表</el-menu-item>
          <el-menu-item index="/stats/heatmap">使用率热力图</el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header>
        <div class="header-left">
          <el-tag :type="isFull ? 'danger' : 'success'" size="large" effect="dark">
            {{ isFull ? '已满' : `空闲 ${overview.availableSpaces || 0}/${overview.totalSpaces || 0}` }}
          </el-tag>
        </div>
        <div class="header-right">
          <el-avatar :size="32" style="background: #409EFF">
            {{ userStore.user?.name?.charAt(0) || 'A' }}
          </el-avatar>
          <el-dropdown @command="handleCommand">
            <span class="username">{{ userStore.user?.name || '管理员' }}</span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main>
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessageBox, ElMessage } from 'element-plus';
import { useUserStore } from '@/stores/user';
import { useParkingStore } from '@/stores/parking';
import socket from '@/utils/socket';
import {
  Van, DataAnalysis, LocationInformation, Tickets,
  Wallet, Calendar, TrendCharts
} from '@element-plus/icons-vue';

const router = useRouter();
const userStore = useUserStore();
const parkingStore = useParkingStore();

const overview = ref({
  totalSpaces: 0,
  availableSpaces: 0,
  isFull: false
});

const isFull = computed(() => overview.value.isFull);

const handleCommand = async (command) => {
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', { type: 'warning' });
      await userStore.logout();
      ElMessage.success('已退出登录');
      router.push('/login');
    } catch (e) {}
  }
};

const handleParkingUpdate = (data) => {
  overview.value = {
    totalSpaces: data.totalSpaces,
    availableSpaces: data.availableSpaces,
    isFull: data.isFull
  };
  parkingStore.updateSpaces(data.spaces);
};

onMounted(async () => {
  socket.connect();
  socket.on('parking:update', handleParkingUpdate);
  await parkingStore.fetchOverview();
  overview.value = parkingStore.overview;
});

onUnmounted(() => {
  socket.off('parking:update', handleParkingUpdate);
});
</script>

<style scoped>
.layout-container {
  height: 100vh;
}
.el-aside {
  background: #304156;
  overflow: hidden;
}
.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #fff;
  font-size: 18px;
  font-weight: bold;
  border-bottom: 1px solid #1f2d3d;
}
.el-menu {
  border-right: none;
}
.el-header {
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e4e7ed;
  padding: 0 20px;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.username {
  cursor: pointer;
  color: #606266;
}
.el-main {
  background: #f0f2f5;
  padding: 20px;
}
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
