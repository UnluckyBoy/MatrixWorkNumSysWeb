/** 前后端共用的前端类型定义。 */

export type SignatureKind = 'applicant' | 'dept' | 'medical' | 'leader'
export type ReviewLevel = 'dept' | 'medical' | 'leader'
export type RecordType = 'application' | 'event'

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
  sign_date: string
}

export interface ApplicationRecord extends ApplicationForm {
  id: number
  app_no: string
  current_level: string
  status: string
  review_note?: string
  pdf_path: string
  created_at: string
  updated_at?: string
  pdf_url?: string
  has_applicant_signature?: boolean
  has_dept_signature?: boolean
  has_medical_signature?: boolean
  has_leader_signature?: boolean
}

export type ApplicationSubmissionResult = ApplicationRecord

export interface EventForm {
  name: string
  phone: string
  department: string
  apply_date: string
  remark: string
  applicant_signature: string
}

export interface EventRecord extends EventForm {
  id: number
  event_no: string
  current_level: string
  status?: string
  review_note?: string
  pdf_path?: string
  created_at: string
  updated_at?: string
  pdf_url?: string
  has_applicant_signature?: boolean
  has_dept_signature?: boolean
  has_medical_signature?: boolean
  has_leader_signature?: boolean
}

export type EventSubmissionResult = EventRecord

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

/** 审核相关 */
export interface ReviewLevelInfo {
  level: ReviewLevel
  name: string
  url: string
}

export interface ReviewPendingItem {
  id: number
  no: string
  name: string
  department: string
  status: string
  current_level: string
  created_at: string
}

export interface ApprovalLog {
  level: string
  action: 'approve' | 'return'
  note: string
  created_at: string
}

export interface ReviewRecordDetail {
  id: number
  status: string
  current_level: string
  review_note?: string
  review_level_name: string
  signatures: Record<SignatureKind, string>
  approval_logs: ApprovalLog[]
  [key: string]: unknown
}

export interface ReviewActionResult extends ApplicationRecord {
  message: string
}
