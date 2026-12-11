<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import AdminLogin from './components/AdminLogin.vue'
import ThemeSettings from './components/ThemeSettings.vue'
import { auth, canAccess, logout, refreshIdentity, resetAuth } from './auth'
import type { UserRole } from './types'

const router = useRouter()
const loginVisible = ref(false)
const pendingRedirect = ref('')

interface MenuItem {
  name: string
  label: string
  icon: string
}

const MENUS: MenuItem[] = [
  { name: 'home', label: '主页', icon: 'House' },
  { name: 'apply', label: '工号申请', icon: 'EditPen' },
  { name: 'event', label: '事件单', icon: 'Tickets' },
  { name: 'records', label: '工号记录', icon: 'Files' },
  { name: 'event-records', label: '事件记录', icon: 'List' },
  { name: 'users', label: '账号管理', icon: 'Setting' },
]

/** 当前角色可见的菜单；未登录按访客处理 */
const visibleMenus = computed(() =>
  MENUS.filter((item) => canAccess(auth.role as UserRole | '', item.name)),
)

function navigate(name: string) {
  router.push({ name })
}

function onAuthRequired(event: Event) {
  const detail = (event as CustomEvent<{ redirect?: string }>).detail
  // 令牌失效（401）会清掉令牌，这里同步重置身份状态，避免菜单仍显示登录态
  resetAuth()
  pendingRedirect.value = detail?.redirect ?? ''
  loginVisible.value = true
}

function onAuthDenied() {
  ElMessage.warning('当前账号无权访问该页面')
}

function onLoginSuccess() {
  loginVisible.value = false
  const target = pendingRedirect.value
  pendingRedirect.value = ''
  if (target && canAccess(auth.role, target)) {
    router.push({ name: target })
  }
}

function onLoginCancel() {
  loginVisible.value = false
  pendingRedirect.value = ''
}

function onLogout() {
  logout()
  router.push({ name: 'apply' })
}

onMounted(() => {
  window.addEventListener('auth-required', onAuthRequired)
  window.addEventListener('auth-denied', onAuthDenied)
  // 首屏校验令牌，决定菜单与用户态显示
  if (!auth.ready) refreshIdentity()
})

onUnmounted(() => {
  window.removeEventListener('auth-required', onAuthRequired)
  window.removeEventListener('auth-denied', onAuthDenied)
})
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="header-inner">
        <div class="brand">
          <div class="brand-mark">M</div>
          <div>
            <div class="brand-title">MatrixOASys</div>
            <div class="brand-sub">Matrix智能办公</div>
          </div>
        </div>
        <nav class="nav">
          <button
            v-for="item in visibleMenus"
            :key="item.name"
            class="nav-item"
            :class="{ active: $route.name === item.name }"
            @click="navigate(item.name)"
          >
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.label }}</span>
          </button>
        </nav>
        <div class="user-area">
          <span v-if="auth.loggedIn" class="user-info">
            {{ auth.username }} · {{ auth.roleLabel }}
          </span>
          <div class="user-actions">
            <ThemeSettings />
            <el-button v-if="auth.loggedIn" size="small" @click="onLogout">
              退出
            </el-button>
            <el-button v-else size="small" type="primary" @click="loginVisible = true">
              登录
            </el-button>
          </div>
        </div>
      </div>
    </header>

    <main class="app-main">
      <router-view v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </router-view>
    </main>

    <AdminLogin
      v-if="loginVisible"
      @success="onLoginSuccess"
      @cancel="onLoginCancel"
    />

    <footer class="app-footer">© 2026 CloudStudio All rights reserved</footer>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.16s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.user-area {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-info {
  font-size: 13px;
  color: var(--el-text-color-regular);
}

@media (max-width: 768px) {
  .header-inner {
    flex-wrap: wrap;
  }

  .nav {
    width: 100%;
    justify-content: space-between;
  }

  .nav-item {
    flex: 1;
    justify-content: center;
    padding: 7px 4px;
    gap: 3px;
  }

  .user-area {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
