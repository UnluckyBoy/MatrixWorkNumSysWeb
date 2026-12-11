import { network } from '../network/NetWork'
import type {
  AdminLoginResult,
  AdminVerifyResult,
  ChangePasswordResult,
  ManagedUser,
  UserCreatePayload,
  UserUpdatePayload,
} from '../types'

export const adminLogin = (username: string, password: string) =>
  network.post<AdminLoginResult>('/admin/login', { username, password })

export const verifyAdmin = () => network.get<AdminVerifyResult>('/admin/verify')

export const changeAdminPassword = (oldPassword: string, newPassword: string) =>
  network.post<ChangePasswordResult>('/admin/change-password', {
    old_password: oldPassword,
    new_password: newPassword,
  })

/** 账号管理（仅管理员可用） */
export const fetchUsers = () => network.get<ManagedUser[]>('/admin/users')

export const createUser = (payload: UserCreatePayload) =>
  network.post<{ success: boolean }>('/admin/users', payload)

export const updateUser = (id: number, payload: UserUpdatePayload) =>
  network.put<{ success: boolean }>(`/admin/users/${id}`, payload)

export const resetUserPassword = (id: number, newPassword: string) =>
  network.post<{ success: boolean }>(`/admin/users/${id}/reset-password`, {
    new_password: newPassword,
  })

export const deleteUser = (id: number) =>
  network.delete<{ success: boolean }>(`/admin/users/${id}`)
