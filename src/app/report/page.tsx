'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Activity, ArrowRight, BarChart3, CalendarDays, CheckCircle2, ChevronRight, Flame, Target } from 'lucide-react'
import { CATEGORIES } from '@/data/exam'
import { categoryStats, overallStats, studyStreak, today, useProgress, weakQuestions } from '@/lib/progress'
import { pct, ProgressBar, toneOf } from '@/components/ui'

export default function ReportPage() {
  const progress = useProgress()
  const [period, setPeriod] = useState(14)
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    const updateDate = () => setNow(new Date())
    updateDate()
    const timer = window.setInterval(updateDate, 60_000)
    window.addEventListener('focus', updateDate)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', updateDate)
    }
  }, [])

  const all = overallStats(progress)
  const weak = weakQuestions(progress)
  const days = now ? Array.from({ length: period }, (_, index) => {
    const date = new Date(now)
    date.setDate(date.getDate() - (period - 1 - index))
    const key = today(date)
    return { key, label: `${date.getMonth() + 1}/${date.getDate()}`, count: progress.daily[key] ?? 0 }
  }) : []
  const goal = progress.settings.dailyGoal
  const max = Math.max(1, goal, ...days.map(day => day.count))
  const answered = days.reduce((sum, day) => sum + day.count, 0)
  const active = days.filter(day => day.count > 0).length
  const firstDay = days[0]
  const lastDay = days[days.length - 1]
  const status = [
    { label: '解答数', value: `${answered.toLocaleString('ja-JP')}問`, detail: `直近${period}日間`, icon: Activity },
    { label: '学習した日', value: `${active}日`, detail: `直近${period}日間`, icon: CalendarDays },
    { label: '累計正答率', value: pct(all.accuracy), detail: '全期間の解答', icon: Target },
    { label: '定着した問題', value: `${all.mastered}問`, detail: '2回連続で正解', icon: CheckCircle2 },
  ]
  const mocks = progress.sessions.filter(session => session.mode === 'mock' && firstDay && lastDay && today(new Date(session.at)) >= firstDay.key && today(new Date(session.at)) <= lastDay.key)

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">学習レポート</h1>
          <p className="mt-1 text-sm text-muted">学習ペースと分野ごとの得意・苦手を確認できます。</p>
        </div>
        <div role="group" aria-label="集計期間" className="flex rounded-xl border border-line bg-surface p-1">
          {[7, 14, 30].map(value => (
            <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}
              className={`min-h-10 rounded-lg px-3 text-sm font-semibold ${period === value ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-sunken'}`}>
              {value}日間
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {status.map(({ label, value, detail, icon: Icon }) => (
          <div key={label} className="card p-3.5 sm:p-4">
            <Icon size={18} className="mb-2 text-accent" aria-hidden />
            <div className="text-xs font-semibold text-muted">{label}</div>
            <div className="tabular text-2xl font-bold">{value}</div>
            <div className="text-xs text-muted">{detail}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-labelledby="activity-heading" className="card min-w-0 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 id="activity-heading" className="font-bold">日別の解答数</h2>
            {firstDay && lastDay && <span className="text-xs text-muted">{firstDay.label} ～ {lastDay.label}</span>}
          </div>
          <p className="mt-1 text-xs text-muted">1日の目標は {goal} 問です。</p>
          <div aria-hidden className="relative mt-5 flex h-36 items-end gap-0.5 border-b border-line bg-sunken/30 sm:gap-1">
            <div className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-muted/70" style={{ bottom: `${(goal / max) * 100}%` }} />
            {days.map(day => (
              <div key={day.key} className="flex h-full min-w-0 flex-1 items-end" title={`${day.label}：${day.count}問`}>
                <div className={`w-full rounded-t-sm ${day.count >= goal ? 'bg-ok' : 'bg-accent/80'}`}
                  style={{ height: `${(day.count / max) * 100}%`, minHeight: day.count ? 3 : 0 }} />
              </div>
            ))}
            {now && !answered && <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-3 text-center text-sm text-muted">この期間の解答はまだありません。</p>}
          </div>
          {firstDay && lastDay && (
            <div className="mt-1 flex justify-between text-xs text-muted" aria-hidden>
              <span>{firstDay.label}</span><span>{lastDay.label}</span>
            </div>
          )}
          <details className="mt-3 text-sm">
            <summary className="w-fit cursor-pointer font-medium text-accent">日ごとの内訳</summary>
            <dl className="mt-2 grid grid-cols-2 gap-x-5 gap-y-1 sm:grid-cols-3">
              {days.map(day => (
                <div key={day.key} className="flex justify-between gap-2 border-b border-line py-1">
                  <dt className="text-muted"><time dateTime={day.key}>{day.label}</time></dt>
                  <dd className="tabular">{day.count}問</dd>
                </div>
              ))}
            </dl>
          </details>
        </section>

        <section className="card flex flex-col bg-gradient-to-br from-accent-soft/70 via-surface to-surface p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-bold"><Flame size={19} className="text-warn" aria-hidden />学習の継続</h2>
          <div className="mt-3">
            <span className="tabular text-4xl font-bold">{now ? studyStreak(progress) : 0}</span>
            <span className="ml-1 text-sm font-semibold text-muted">日連続</span>
          </div>
          <p className="mb-5 mt-2 text-sm text-muted">{weak.length ? `復習できる苦手問題が ${weak.length} 問あります。` : '演習を続けると、ここに復習できる苦手問題が表示されます。'}</p>
          <Link href={weak.length ? '/quiz?mode=weak' : '/practice'} className="btn-primary mt-auto w-fit">
            {weak.length ? '苦手問題を復習する' : '分野別演習へ'}<ArrowRight size={16} aria-hidden />
          </Link>
        </section>
      </div>

      <section className="card p-4 sm:p-5">
        <h2 className="font-bold">分野別の習熟度</h2>
        <p className="mt-1 text-xs text-muted">全期間の記録です。バーは各分野で解答した問題の割合を示します。</p>
        <div className="mt-3 grid gap-x-6 md:grid-cols-2">
          {CATEGORIES.map(category => {
            const stat = categoryStats(progress, category.id)
            return (
              <Link key={category.id} href={`/practice/${category.id}`} className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto_1rem] items-center gap-3 rounded-lg border-b border-line px-1 py-2 hover:bg-sunken">
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{category.name}</div>
                  <ProgressBar className="mt-1 h-1.5" value={stat.total ? stat.answered / stat.total : 0} tone={toneOf(stat.accuracy)} />
                </div>
                <div className="tabular text-right text-xs text-muted">
                  <div>正答率 <span className="font-semibold text-ink">{pct(stat.accuracy)}</span></div>
                  <div>{stat.answered}/{stat.total}問</div>
                </div>
                <ChevronRight size={16} className="text-muted" aria-hidden />
              </Link>
            )
          })}
        </div>
      </section>

      <section className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-bold"><BarChart3 size={18} className="text-accent" aria-hidden />模擬試験の成績</h2>
          <Link href="/review" className="text-sm font-semibold text-accent hover:underline">学習履歴を開く</Link>
        </div>
        {mocks.length ? (
          <ul className="mt-2 divide-y divide-line">
            {mocks.slice(0, 5).map(mock => (
              <li key={mock.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>{mock.title} <span className="block text-xs text-muted sm:inline"><time dateTime={today(new Date(mock.at))}>{today(new Date(mock.at))}</time></span></span>
                <span className="tabular shrink-0 font-semibold">{mock.correct}/{mock.total}問</span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">この期間に完了した模擬試験はありません。</p>}
      </section>
    </div>
  )
}
