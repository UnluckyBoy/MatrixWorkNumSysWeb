/** 前后端共用的前端类型定义。 */

export type SignatureKind = 'applicant' | 'dept'

export interface ApplicationForm {
  name: string
  gender: string
  id_card: string
  department: string
  position: string
  title: string
  education: string
  phone: string
  email: string
  hire_date: string
  license_no: string
  applicant_signature: string
  dept_head_signature: string
  sign_date: string
}

export interface ApplicationRecord extends ApplicationForm {
  id: number
  app_no: string
  status: string
  pdf_path: string
  created_at: string
  pdf_url?: string
  has_applicant_signature?: boolean
  has_dept_signature?: boolean
  download_token?: string
}

export type ApplicationSubmissionResult = ApplicationRecord & {
  download_token: string
}

export interface EventForm {
  name: string
  phone: string
  department: string
  apply_date: string
  remark: string
  applicant_signature: string
  dept_head_signature: string
}

export interface EventRecord extends EventForm {
  id: number
  event_no: string
  status?: string
  pdf_path?: string
  created_at: string
  pdf_url?: string
  has_applicant_signature?: boolean
  has_dept_signature?: boolean
  download_token?: string
}

export type EventSubmissionResult = EventRecord & {
  download_token: string
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
}

export interface AdminLoginResult {
  token: string
  username: string
  expires_in: number
}

export interface AdminVerifyResult {
  valid: boolean
}

export interface ChangePasswordResult {
  success: boolean
  message: string
}

export interface DeleteResult {
  success: boolean
}