import { network } from '../network/NetWork'
import type { OverviewStats } from '../types'

/** 公开接口：最近 N 天统计，访客可查看 */
export const fetchOverviewStats = (days = 7) =>
  network.get<OverviewStats>('/stats/overview', { days })
