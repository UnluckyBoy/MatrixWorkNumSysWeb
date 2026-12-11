/** 路由与权限守卫：菜单可见性与路由访问统一由角色控制。 */

import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { auth, canAccess, refreshIdentity } from '../auth'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/home' },
  {
    path: '/home',
    name: 'home',
    component: () => import('../views/HomeView.vue'),
    meta: { title: '主页', public: true },
  },
  {
    path: '/apply',
    name: 'apply',
    component: () => import('../views/ApplyForm.vue'),
    meta: { title: '工号申请', public: true },
  },
  {
    path: '/event',
    name: 'event',
    component: () => import('../views/EventForm.vue'),
    meta: { title: '事件单', public: true },
  },
  {
    path: '/records',
    name: 'records',
    component: () => import('../views/RecordList.vue'),
    meta: { title: '工号记录' },
  },
  {
    path: '/event-records',
    name: 'event-records',
    component: () => import('../views/EventRecordList.vue'),
    meta: { title: '事件记录' },
  },
  {
    path: '/users',
    name: 'users',
    component: () => import('../views/UserManage.vue'),
    meta: { title: '账号管理' },
  },
  { path: '/:pathMatch(.*)*', redirect: '/home' },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
})

/** 需要登录后才能访问的路由名（home/apply/event 为公开路由） */
function needsLogin(name: unknown): boolean {
  return (
    name !== 'home' &&
    name !== 'apply' &&
    name !== 'event' &&
    name !== undefined &&
    name !== null
  )
}

router.beforeEach(async (to) => {
  const name = String(to.name ?? '')

  // 首次导航先完成身份校验，确保角色判定基于查库的最新结果
  if (!auth.ready) {
    await refreshIdentity()
  }

  // 公开路由直接放行
  if (!needsLogin(to.name)) {
    return true
  }

  // 未登录：记录目标路由并通知 App 弹出登录框，阻止本次导航
  if (!auth.loggedIn) {
    window.dispatchEvent(
      new CustomEvent('auth-required', { detail: { redirect: name } }),
    )
    return false
  }

  // 已登录但角色无权访问：回到该角色的默认页
  if (!canAccess(auth.role, name)) {
    window.dispatchEvent(
      new CustomEvent('auth-denied', { detail: { route: name } }),
    )
    return { name: 'apply' }
  }

  return true
})

export default router
