import { type NextRequest } from 'next/server'
import { fail, json, withDb } from '@/lib/server/api'
import { analyticsFromEventLog } from '@/lib/server/usageAnalytics'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'

export async function GET(req: NextRequest) {
  const { db, res } = withDb()
  if (res) return res

  const requestedDays = Number(req.nextUrl.searchParams.get('days'))
  const days = Math.min(Math.max(Math.floor(requestedDays) || 30, 7), 365)
  const { data, error } = await db.rpc('admin_usage_analytics', { since_days: days })
  if (!error) return json({ days, ...(data as Record<string, unknown>) })

  if (error.code === 'PGRST202' || error.code === '42883') {
    try {
      return json({ days, ...await analyticsFromEventLog(db, days) })
    } catch (error) {
      console.error('Analytics event query failed', error)
    }
  } else {
    console.error('Analytics RPC failed', error)
  }
  return fail('利用状況の集計に失敗しました。', 500)
}
