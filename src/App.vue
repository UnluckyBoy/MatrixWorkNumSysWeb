<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import ApplyForm from './views/ApplyForm.vue'
import RecordList from './views/RecordList.vue'
import EventForm from './views/EventForm.vue'
import EventRecordList from './views/EventRecordList.vue'
import ReviewCenter from './views/ReviewCenter.vue'
import AdminLogin from './components/AdminLogin.vue'
import { verifyAdmin } from './api'
import { network } from './network/NetWork'
import type { ReviewLevel } from './types'

type ViewKey = 'apply' | 'event' | 'records' | 'event-records'
type RecordViewKey = Extract<ViewKey, 'records' | 'event-records'>

const active = ref<ViewKey>('apply')
const loginVisible = ref(false)
const pendingTarget = ref<ViewKey | ''>('')
const recordsKey = ref(0)

// 审核模式：URL 带 ?review=<level>&token=<token> 时进入，无需登录
const reviewLevel = ref<ReviewLevel | ''>('')
const reviewToken = ref('')
const isReviewMode = computed(() => Boolean(reviewLevel.value && reviewToken.value))

const RECORD_VIEWS: RecordViewKey[] = ['records', 'event-records']

function isRecordView(view: ViewKey | ''): view is RecordViewKey {
  return (RECORD_VIEWS as string[]).includes(view)
}

function initReviewMode() {
  const params = new URLSearchParams(window.location.search)
  const level = params.get('review') || ''
  const token = params.get('token') || ''
  if (['dept', 'medical', 'leader'].includes(level) && token) {
    reviewLevel.value = level as ReviewLevel
    reviewToken.value = token
  }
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
  initReviewMode()
  if (isReviewMode.value) return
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
    <header v-if="!isReviewMode" class="app-header">
      <div class="header-inner">
        <div class="brand">
          <div class="brand-mark">医</div>
          <div>
            <div class="brand-title">工号申请系统</div>
            <div class="brand-sub">医疗机构人员办公工号申请与归档</div>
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
      <ReviewCenter
        v-if="isReviewMode"
        :level="reviewLevel as ReviewLevel"
        :token="reviewToken"
      />
      <Transition v-else name="fade" mode="out-in">
        <ApplyForm v-if="active === 'apply'" key="apply" @submitted="goRecords" />
        <EventForm v-else-if="active === 'event'" key="event" @submitted="goEventRecords" />
        <RecordList v-else-if="active === 'records'" :key="`records-${recordsKey}`" />
        <EventRecordList v-else :key="`event-records-${recordsKey}`" />
      </Transition>
    </main>

    <AdminLogin
      v-if="loginVisible && !isReviewMode"
      @success="onLoginSuccess"
      @cancel="onLoginCancel"
    />

    <footer v-if="!isReviewMode" class="app-footer">医疗机构人事管理 · 申请经多级审核通过后自动生成 PDF 归档</footer>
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
