import { network } from '../network/NetWork'
import type {
  ApplicationForm,
  ApplicationRecord,
  ApplicationSubmissionResult,
  DeleteResult,
  PaginatedResult,
  SignatureKind,
} from '../types'

export interface ApplicationQuery {
  keyword?: string
  department?: string
  page?: number
  page_size?: number
}

export const submitApplication = (data: ApplicationForm) =>
  network.post<ApplicationSubmissionResult>('/applications', data)

export const fetchApplications = (params: ApplicationQuery = {}) =>
  network.get<PaginatedResult<ApplicationRecord>>('/applications', { ...params })

export const fetchApplication = (id: number) =>
  network.get<ApplicationRecord>(`/applications/${id}`)

export const deleteApplication = (id: number) =>
  network.delete<DeleteResult>(`/applications/${id}`)

export const fetchDepartments = () => network.get<string[]>('/departments')

export const pdfUrl = (id: number, token?: string) =>
  network.resource(`/applications/${id}/pdf`, token)

export const signatureUrl = (id: number, kind: SignatureKind) =>
  network.resource(`/applications/${id}/signature/${kind}`)
