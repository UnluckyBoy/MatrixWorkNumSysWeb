import { network } from '../network/NetWork'
import type {
  AdminLoginResult,
  AdminVerifyResult,
  ChangePasswordResult,
} from '../types'

export const adminLogin = (username: string, password: string) =>
  network.post<AdminLoginResult>('/admin/login', { username, password })

export const verifyAdmin = () => network.get<AdminVerifyResult>('/admin/verify')

export const changeAdminPassword = (oldPassword: string, newPassword: string) =>
  network.post<ChangePasswordResult>('/admin/change-password', {
    old_password: oldPassword,
    new_password: newPassword,
  })
