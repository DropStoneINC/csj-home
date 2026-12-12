'use client'
import { useState } from 'react'
import { Activity, CalendarDays, Repeat2, UsersRound } from 'lucide-react'
import { useApi, fmtDateTime } from '@/components/admin/api'
import { LoadState } from '@/components/admin/AdminShell'
import { ProgressBar, Stat } from '@/components/ui'

interface Analytics {
  days: number
  summary: {
    active_users: number
    returning_users: number
    frequent_users: number
    returning_rate: number
    events_per_user: number
    answers_per_user: number
    average_active_days: number
  }
  frequency: { key: string; label: string; users: number }[]
  daily: { day: string; users: number; events: number }[]
  users: {
    user_label: string
    last_seen: string
    active_days: number
    events: number
    answers: number
    sessions: number
    ai_asks: number
  }[]
}

function DailyUsers({ data }: { data: Analytics['daily'] }) {
  const max = Math.max(1, ...data.map(d => d.users))
  const label = (day: string) => {
    const [, month, date] = day.slice(0, 10).split('-')
    return `${Number(month)}/${Number(date)}`
  }

  return (
    <div>
      <div className="flex h-44 items-end gap-[3px] border-b border-line">
        {data.map(d => (
          <div key={d.day} className="group relative flex h-full min-w-0 flex-1 items-end" title={`${label(d.day)}: ${d.users}人 / ${d.events}イベント`}>
            <div
              className="w-full rounded-t bg-accent/70 transition-colors group-hover:bg-accent"
              style={{ height: d.users ? `${Math.max(3, (d.users / max) * 100)}%` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted tabular">
        <span>{data[0] && label(data[0].day)}</span>
        <span>最大 {max.toLocaleString()}人</span>
        <span>{data.length > 1 && label(data[data.length - 1].day)}</span>
      </div>
    </div>
  )
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30)
  const { data, error, loading } = useApi<Analytics>(`/api/admin/analytics?days=${days}`)
  const maxFrequency = Math.max(1, ...(data?.frequency.map(f => f.users) ?? []))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">アナリティクス</h1>
          <p className="mt-1 text-sm text-muted">匿名の端末IDをもとに、利用頻度と継続利用を集計しています（日付は日本時間）。</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          集計期間
          <select value={days} onChange={e => setDays(Number(e.target.value))} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-ink">
            {[7, 30, 90, 180, 365].map(d => <option key={d} value={d}>直近{d}日</option>)}
          </select>
        </label>
      </div>

      {!data && <LoadState loading={loading} error={error} />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat
              label="アクティブユーザー"
              value={data.summary.active_users.toLocaleString()}
              sub={<span className="inline-flex items-center gap-1"><UsersRound className="h-3.5 w-3.5" />期間内に利用</span>}
            />
            <Stat
              label="継続利用率"
              value={`${Math.round(data.summary.returning_rate * 100)}%`}
              sub={<span className="inline-flex items-center gap-1"><Repeat2 className="h-3.5 w-3.5" />2日以上利用 {data.summary.returning_users.toLocaleString()}人</span>}
            />
            <Stat
              label="1人あたり利用イベント"
              value={data.summary.events_per_user.toLocaleString()}
              sub={<span className="inline-flex items-center gap-1"><Activity className="h-3.5 w-3.5" />解答・完了・AI質問</span>}
            />
            <Stat
              label="平均アクティブ日数"
              value={`${data.summary.average_active_days.toLocaleString()}日`}
              sub={<span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />4日以上利用 {data.summary.frequent_users.toLocaleString()}人</span>}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(20rem,1fr)]">
            <section className="card p-5">
              <div className="mb-5">
                <h2 className="font-bold">日別アクティブユーザー</h2>
                <p className="text-xs text-muted">その日に1回以上利用イベントを送信した匿名端末数</p>
              </div>
              <DailyUsers data={data.daily} />
            </section>

            <section className="card p-5">
              <div className="mb-5">
                <h2 className="font-bold">利用日数の分布</h2>
                <p className="text-xs text-muted">期間中に利用した日数ごとのユーザー数</p>
              </div>
              <div className="space-y-4">
                {data.frequency.map(f => (
                  <div key={f.key}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span>{f.label}</span>
                      <span className="tabular font-semibold">{f.users.toLocaleString()}人</span>
                    </div>
                    <ProgressBar value={f.users / maxFrequency} />
                  </div>
                ))}
              </div>
              <p className="mt-5 border-t border-line pt-3 text-xs text-muted">1人あたりの平均解答数: {data.summary.answers_per_user.toLocaleString()}問</p>
            </section>
          </div>

          <section className="card overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-bold">ユーザー別の利用状況</h2>
              <p className="text-xs text-muted">アクティブ日数・利用量が多い順の上位100端末。端末IDは復元できない匿名ラベルで表示します。</p>
            </div>
            {data.users.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-sm">
                  <thead className="border-b border-line bg-sunken/50 text-left text-xs text-muted">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">ユーザー</th>
                      <th className="px-3 py-2.5 text-right font-medium">利用日数</th>
                      <th className="px-3 py-2.5 text-right font-medium">解答</th>
                      <th className="px-3 py-2.5 text-right font-medium">完了</th>
                      <th className="px-3 py-2.5 text-right font-medium">AI質問</th>
                      <th className="px-3 py-2.5 text-right font-medium">全イベント</th>
                      <th className="px-5 py-2.5 font-medium">最終利用</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.users.map(user => (
                      <tr key={user.user_label} className="hover:bg-sunken/50">
                        <td className="px-5 py-3 font-mono text-xs font-semibold">{user.user_label}</td>
                        <td className="tabular px-3 py-3 text-right font-semibold">{user.active_days}日</td>
                        <td className="tabular px-3 py-3 text-right">{user.answers.toLocaleString()}</td>
                        <td className="tabular px-3 py-3 text-right">{user.sessions.toLocaleString()}</td>
                        <td className="tabular px-3 py-3 text-right">{user.ai_asks.toLocaleString()}</td>
                        <td className="tabular px-3 py-3 text-right">{user.events.toLocaleString()}</td>
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-muted">{fmtDateTime(user.last_seen)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-10 text-center text-sm text-muted">この期間の利用データはありません</p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
