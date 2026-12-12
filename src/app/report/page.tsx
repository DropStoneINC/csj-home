'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, BarChart3, CalendarDays, CheckCircle2, ChevronRight, Flame, Target } from 'lucide-react'
import { CATEGORIES } from '@/data/exam'
import { categoryStats, overallStats, studyStreak, today, useProgress, weakQuestions } from '@/lib/progress'
import { pct, ProgressBar, toneOf } from '@/components/ui'

const numberFormat = new Intl.NumberFormat('ja-JP')

function ReportValue({ value, unit }: { value: number | null; unit: string }) {
  const current = useRef(0)
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    const target = value ?? 0
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || current.current === target) {
      current.current = target
      setDisplay(target)
      return
    }
    const start = current.current
    const startedAt = performance.now()
    let frame: number
    const tick = (now: number) => {
      const position = Math.min(1, (now - startedAt) / 420)
      current.current = Math.round(start + (target - start) * (1 - (1 - position) ** 3))
      setDisplay(current.current)
      if (position < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])

  if (value === null) return <span>—</span>
  return (
    <>
      <span className="sr-only">{numberFormat.format(value)}{unit}</span>
      <span aria-hidden>{numberFormat.format(display)}<span className="ml-0.5 text-sm font-semibold">{unit}</span></span>
    </>
  )
}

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
  const max = Math.ceil(Math.max(1, goal, ...days.map(day => day.count)) / 4) * 4
  const answered = days.reduce((sum, day) => sum + day.count, 0)
  const active = days.filter(day => day.count > 0).length
  const firstDay = days[0]
  const lastDay = days[days.length - 1]
  const status = [
    { label: '解答数', value: answered, unit: '問', detail: `直近${period}日間`, icon: Activity },
    { label: '学習した日', value: active, unit: '日', detail: `直近${period}日間`, icon: CalendarDays },
    { label: '累計正答率', value: all.accuracy === null ? null : Math.round(all.accuracy * 100), unit: '%', detail: '全期間の解答', icon: Target },
    { label: '定着した問題', value: all.mastered, unit: '問', detail: '2回連続で正解', icon: CheckCircle2 },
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

      <section aria-labelledby="activity-heading" className="card min-w-0 bg-gradient-to-br from-accent-soft/50 via-surface to-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 id="activity-heading" className="flex items-center gap-2 text-lg font-bold">
            <BarChart3 size={20} className="text-accent" aria-hidden />日別の解答数
          </h2>
          {firstDay && lastDay && <span className="text-xs text-muted">{firstDay.label} ～ {lastDay.label}</span>}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-accent" aria-hidden />解答数</span>
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-ok" aria-hidden />目標達成</span>
          <span className="flex items-center gap-1.5"><i className="w-3 border-t border-dashed border-muted" aria-hidden />目標 {goal} 問</span>
        </div>
        <div className="relative mt-5 flex h-36 sm:h-52">
          <div aria-hidden className="tabular flex w-10 shrink-0 flex-col justify-between pr-2 text-right text-[10px] leading-none text-muted">
            <span>{max}</span><span>{max / 2}</span><span>0</span>
          </div>
          <div className="relative flex min-w-0 flex-1 items-end border-y border-line">
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-1/2 border-t border-line" />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-muted/70" style={{ bottom: `${(goal / max) * 100}%` }} />
            <div key={period} aria-hidden className="relative flex h-full min-w-0 flex-1 items-end gap-[2px] px-0.5 sm:gap-1.5 sm:px-1">
              {days.map((day, index) => (
                <div key={day.key} className="flex h-full min-w-0 flex-1 items-end justify-center" title={`${day.label}：${day.count}問`}>
                  <div className={`report-bar w-full max-w-14 rounded-t-md bg-gradient-to-t motion-safe:transition-[height] motion-safe:duration-300 ${day.count >= goal ? 'from-ok/50 to-ok' : 'from-accent/50 to-accent'}`}
                    style={{ height: `${(day.count / max) * 100}%`, minHeight: day.count ? 3 : 0, animationDelay: `${Math.min(index * 10, 180)}ms` }} />
                </div>
              ))}
            </div>
            {now && !answered && <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-lg bg-surface/90 px-3 py-1 text-center text-sm text-muted">この期間の解答はまだありません。</p>}
          </div>
        </div>
        {firstDay && lastDay && (
          <div className="ml-10 mt-1 flex justify-between text-xs text-muted" aria-hidden>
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

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {status.map(({ label, value, unit, detail, icon: Icon }) => (
          <div key={label} className="card p-3.5 sm:p-4">
            <Icon size={18} className="mb-2 text-accent" aria-hidden />
            <div className="text-xs font-semibold text-muted">{label}</div>
            <div className="tabular text-2xl font-bold sm:text-3xl"><ReportValue value={value} unit={unit} /></div>
            <div className="text-xs text-muted">{detail}</div>
          </div>
        ))}
      </div>

      <section className="card flex flex-col gap-3 bg-gradient-to-br from-accent-soft/60 via-surface to-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 font-bold"><Flame size={19} className="text-warn" aria-hidden />学習の継続</h2>
          <div className="tabular mt-1 text-3xl font-bold"><ReportValue value={now ? studyStreak(progress) : 0} unit="日連続" /></div>
          <p className="mt-1 text-sm text-muted">{weak.length ? `復習できる苦手問題が ${weak.length} 問あります。` : '演習を続けると、ここに復習できる苦手問題が表示されます。'}</p>
        </div>
        <Link href={weak.length ? '/quiz?mode=weak' : '/practice'} className="btn-primary w-fit shrink-0">
          {weak.length ? '苦手問題を復習する' : '分野別演習へ'}<ArrowRight size={16} aria-hidden />
        </Link>
      </section>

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
