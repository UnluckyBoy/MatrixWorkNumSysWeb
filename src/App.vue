<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import ApplyForm from './views/ApplyForm.vue'
import RecordList from './views/RecordList.vue'
import EventForm from './views/EventForm.vue'
import EventRecordList from './views/EventRecordList.vue'
import AdminLogin from './components/AdminLogin.vue'
import { verifyAdmin } from './api'
import { network } from './network/NetWork'

type ViewKey = 'apply' | 'event' | 'records' | 'event-records'
type RecordViewKey = Extract<ViewKey, 'records' | 'event-records'>

const active = ref<ViewKey>('apply')
const loginVisible = ref(false)
const pendingTarget = ref<ViewKey | ''>('')
const recordsKey = ref(0)

const RECORD_VIEWS: RecordViewKey[] = ['records', 'event-records']

function isRecordView(view: ViewKey | ''): view is RecordViewKey {
  return (RECORD_VIEWS as string[]).includes(view)
}

async function navigate(target: ViewKey) {
  if (isRecordView(target)) {
    // 进入记录页前先查库实时校验身份；无令牌或已失效则弹登录框
    if (!network.getToken()) {
      pendingTarget.value = target
      loginVisible.value = true
      return
    }
    try {
      await verifyAdmin()
    } catch {
      network.clearToken()
      pendingTarget.value = target
      loginVisible.value = true
      return
    }
  }
  active.value = target
}

function goRecords() {
  navigate('records')
}

function goEventRecords() {
  navigate('event-records')
}

function onLoginSuccess() {
  loginVisible.value = false
  // 切换记录页前强制重建组件，避免 401 时的旧数据残留
  recordsKey.value += 1
  if (pendingTarget.value) {
    active.value = pendingTarget.value
    pendingTarget.value = ''
  }
}

function onLoginCancel() {
  loginVisible.value = false
  // 登录取消时退回申请页，不展示无权限的记录页
  if (isRecordView(active.value)) {
    active.value = 'apply'
  }
  pendingTarget.value = ''
}

function onAuthRequired(): void {
  // 只有在记录页（或正在进入记录页）时才弹登录框，避免申请页被无关 401 打扰
  if (isRecordView(active.value) || pendingTarget.value) {
    loginVisible.value = true
  }
}

onMounted(() => {
  window.addEventListener('admin-auth-required', onAuthRequired)
  // 若本地存有令牌，先验证有效性；失效则由拦截器触发登录
  if (network.getToken()) {
    verifyAdmin().catch(() => {
      if (isRecordView(active.value)) active.value = 'apply'
    })
  }
})

onUnmounted(() => {
  window.removeEventListener('admin-auth-required', onAuthRequired)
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
            class="nav-item"
            :class="{ active: active === 'apply' }"
            @click="navigate('apply')"
          >
            <el-icon><EditPen /></el-icon>
            <span>工号申请</span>
          </button>
          <button
            class="nav-item"
            :class="{ active: active === 'event' }"
            @click="navigate('event')"
          >
            <el-icon><Tickets /></el-icon>
            <span>事件单</span>
          </button>
          <button
            class="nav-item"
            :class="{ active: active === 'records' }"
            @click="navigate('records')"
          >
            <el-icon><Files /></el-icon>
            <span>工号记录</span>
          </button>
          <button
            class="nav-item"
            :class="{ active: active === 'event-records' }"
            @click="navigate('event-records')"
          >
            <el-icon><List /></el-icon>
            <span>事件记录</span>
          </button>
        </nav>
      </div>
    </header>

    <main class="app-main">
      <Transition name="fade" mode="out-in">
        <ApplyForm v-if="active === 'apply'" key="apply" @submitted="goRecords" />
        <EventForm v-else-if="active === 'event'" key="event" @submitted="goEventRecords" />
        <RecordList v-else-if="active === 'records'" :key="`records-${recordsKey}`" />
        <EventRecordList v-else :key="`event-records-${recordsKey}`" />
      </Transition>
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
}
</style>
