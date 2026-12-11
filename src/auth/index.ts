/** 登录身份状态：集中管理当前用户角色，供路由守卫与菜单使用。 */

import { reactive } from 'vue'
import type { UserRole } from '../types'
import { network } from '../network/NetWork'
import { verifyAdmin } from '../api'

interface AuthState {
  /** 是否已登录并校验通过 */
  loggedIn: boolean
  username: string
  role: UserRole | ''
  roleLabel: string
  /** 初始化时是否已完成首次校验，避免守卫与启动时校验冲突 */
  ready: boolean
}

export const auth = reactive<AuthState>({
  loggedIn: false,
  username: '',
  role: '',
  roleLabel: '',
  ready: false,
})

/** 角色能访问的路由名称集合；主页/工号申请/事件单对所有角色（含访客）公开 */
export const ROLE_ROUTES: Record<UserRole | 'guest', string[]> = {
  guest: ['home', 'apply', 'event'],
  user: ['home', 'apply', 'event'],
  specialist: ['home', 'apply', 'event'],
  admin: ['home', 'apply', 'event', 'records', 'event-records', 'users'],
}

export function canAccess(role: UserRole | 'guest' | '', routeName: string): boolean {
  const key = (role || 'guest') as UserRole | 'guest'
  return (ROLE_ROUTES[key] ?? []).includes(routeName)
}

/** 用当前令牌查库刷新身份；无令牌或失效则重置为访客。返回是否登录。 */
export async function refreshIdentity(): Promise<boolean> {
  if (!network.getToken()) {
    resetAuth()
    auth.ready = true
    return false
  }
  try {
    const info = await verifyAdmin()
    auth.loggedIn = true
    auth.username = info.username
    auth.role = info.role
    auth.roleLabel = info.role_label
    auth.ready = true
    return true
  } catch {
    resetAuth()
    auth.ready = true
    return false
  }
}

/** 登录成功后由登录组件调用，立即写入身份。 */
export function setIdentity(username: string, role: UserRole, roleLabel: string): void {
  auth.loggedIn = true
  auth.username = username
  auth.role = role
  auth.roleLabel = roleLabel
  auth.ready = true
}

export function resetAuth(): void {
  auth.loggedIn = false
  auth.username = ''
  auth.role = ''
  auth.roleLabel = ''
}

export function logout(): void {
  network.clearToken()
  resetAuth()
}
