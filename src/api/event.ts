import { network } from '../network/NetWork'
import type {
  DeleteResult,
  EventForm,
  EventRecord,
  EventSubmissionResult,
  PaginatedResult,
  SignatureKind,
} from '../types'

export interface EventQuery {
  keyword?: string
  department?: string
  page?: number
  page_size?: number
}

export const submitEvent = (data: EventForm) =>
  network.post<EventSubmissionResult>('/events', data)

export const fetchEvents = (params: EventQuery = {}) =>
  network.get<PaginatedResult<EventRecord>>('/events', { ...params })

export const fetchEvent = (id: number) => network.get<EventRecord>(`/events/${id}`)

export const deleteEvent = (id: number) => network.delete<DeleteResult>(`/events/${id}`)

export const eventPdfUrl = (id: number, token?: string) =>
  network.resource(`/events/${id}/pdf`, token)

export const eventSignatureUrl = (id: number, kind: SignatureKind) =>
  network.resource(`/events/${id}/signature/${kind}`)
