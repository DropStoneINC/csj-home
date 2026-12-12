import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

const DAY_MS = 86_400_000
const JST_OFFSET_MS = 9 * 60 * 60 * 1000
const dateKey = (ms: number) => new Date(ms + JST_OFFSET_MS).toISOString().slice(0, 10)

type UsageEvent = {
  id: number
  client_id: string
  created_at: string
  type: 'answer' | 'session' | 'ai_ask'
}

type DeviceUsage = {
  days: Set<string>
  lastSeen: number
  events: number
  answers: number
  sessions: number
  aiAsks: number
}

/** Use the existing RLS-protected event log when the analytics RPC has not been installed. */
export async function analyticsFromEventLog(db: SupabaseClient, days: number, now = new Date()) {
  const todayStart = Math.floor((now.getTime() + JST_OFFSET_MS) / DAY_MS) * DAY_MS - JST_OFFSET_MS
  const start = todayStart - (days - 1) * DAY_MS
  const startIso = new Date(start).toISOString()
  const endIso = new Date(todayStart + DAY_MS).toISOString()
  const daily = Array.from({ length: days }, (_, index) => ({ day: dateKey(start + index * DAY_MS), users: 0, events: 0 }))
  const dailyByDate = new Map(daily.map(row => [row.day, row]))
  const devices = new Map<string, DeviceUsage>()
  let beforeId: number | undefined
  let totalEvents = 0
  let totalAnswers = 0

  for (;;) {
    let query = db.from('events')
      .select('id,client_id,created_at,type')
      .gte('created_at', startIso)
      .lt('created_at', endIso)
      .order('id', { ascending: false })
      .limit(1000)
    if (beforeId !== undefined) query = query.lt('id', beforeId)

    const { data, error } = await query.returns<UsageEvent[]>()
    if (error) throw new Error(error.message)
    if (!data?.length) break
    beforeId = data[data.length - 1].id

    for (const event of data) {
      const at = Date.parse(event.created_at)
      const today = dailyByDate.get(dateKey(at))!
      let device = devices.get(event.client_id)
      if (!device) {
        device = { days: new Set(), lastSeen: at, events: 0, answers: 0, sessions: 0, aiAsks: 0 }
        devices.set(event.client_id, device)
      }
      if (!device.days.has(today.day)) {
        device.days.add(today.day)
        today.users += 1
      }
      today.events += 1
      device.lastSeen = Math.max(device.lastSeen, at)
      device.events += 1
      totalEvents += 1
      if (event.type === 'answer') {
        device.answers += 1
        totalAnswers += 1
      } else if (event.type === 'session') {
        device.sessions += 1
      } else {
        device.aiAsks += 1
      }
    }
  }

  const frequency = [
    { key: 'once', label: '1日だけ', users: 0 },
    { key: 'light', label: '2〜3日', users: 0 },
    { key: 'regular', label: '4〜7日', users: 0 },
    { key: 'core', label: '8日以上', users: 0 },
  ]
  let activeDays = 0
  devices.forEach(device => {
    const count = device.days.size
    activeDays += count
    if (count === 1) frequency[0].users += 1
    else if (count <= 3) frequency[1].users += 1
    else if (count <= 7) frequency[2].users += 1
    else frequency[3].users += 1
  })

  const active = devices.size
  const returning = active - frequency[0].users
  const average = (total: number, decimals = 1) => active ? Number((total / active).toFixed(decimals)) : 0
  const users = Array.from(devices.entries())
    .sort(([, a], [, b]) => b.days.size - a.days.size || b.events - a.events || b.lastSeen - a.lastSeen)
    .slice(0, 100)
    .map(([id, usage]) => ({
      user_label: `匿名 ${createHash('md5').update(id).digest('hex').slice(0, 8).toUpperCase()}`,
      last_seen: new Date(usage.lastSeen).toISOString(),
      active_days: usage.days.size,
      events: usage.events,
      answers: usage.answers,
      sessions: usage.sessions,
      ai_asks: usage.aiAsks,
    }))

  return {
    summary: {
      active_users: active,
      returning_users: returning,
      frequent_users: frequency[2].users + frequency[3].users,
      returning_rate: average(returning, 4),
      events_per_user: average(totalEvents),
      answers_per_user: average(totalAnswers),
      average_active_days: average(activeDays),
    },
    frequency,
    daily,
    users,
  }
}
