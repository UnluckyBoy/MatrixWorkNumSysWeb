// 多级审核接口：全部使用审核专属链接令牌鉴权，不依赖管理员登录
import { network } from '../network/NetWork'
import type {
  ReviewLevelInfo,
  ReviewPendingItem,
  ReviewRecordDetail,
  ReviewActionResult,
  RecordType,
  ReviewLevel,
} from '../types'

/** 管理员：获取三级审核专属链接 */
export function fetchReviewLinks(): Promise<Record<string, ReviewLevelInfo>> {
  return network.get('/review/links')
}

/** 公开：层级名称表 */
export function fetchReviewLevels(): Promise<Record<string, string>> {
  return network.reviewGet('/review/levels')
}

/** 待审列表 */
export function fetchPending(
  recordType: RecordType,
  level: ReviewLevel,
  token: string,
): Promise<{ total: number; items: ReviewPendingItem[] }> {
  return network.reviewGet(`/review/pending/${recordType}/${level}`, { token })
}

/** 审核详情（含各级签名 data URL 与审核记录） */
export function fetchReviewRecord(
  recordType: RecordType,
  level: ReviewLevel,
  token: string,
  recordId: number,
): Promise<ReviewRecordDetail> {
  return network.reviewGet(`/review/record/${recordType}/${level}/${recordId}`, { token })
}

/** 执行审核动作（通过/退回） */
export function submitReviewAction(
  recordType: RecordType,
  level: ReviewLevel,
  token: string,
  recordId: number,
  data: { action: 'approve' | 'return'; signature: string; note: string },
): Promise<ReviewActionResult> {
  return network.reviewPost(`/review/action/${recordType}/${level}/${recordId}?token=${encodeURIComponent(token)}`, data)
}
