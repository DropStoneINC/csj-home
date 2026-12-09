'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, Clock3, Download, Moon, Sun, Target, UserRound } from 'lucide-react'
import { usePwa } from '@/components/PwaProvider'
import { useThemeSettings } from '@/components/ThemeProvider'
import { DAILY_GOALS, updateSettings, useProgress } from '@/lib/progress'
import { supabaseEnabled } from '@/lib/supabase'
import { useSync } from '@/lib/sync'
import type { ThemeMode } from '@/lib/theme'

const modes = [
  { value: 'light', label: 'ライト', icon: Sun },
  { value: 'dark', label: 'ダーク', icon: Moon },
  { value: 'schedule', label: '時間で自動', icon: Clock3 },
] as const satisfies ReadonlyArray<{ value: ThemeMode; label: string; icon: typeof Sun }>

const field = 'mt-1.5 block min-h-11 w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink'
// Safari のネイティブ日付・時刻欄がグリッドの列幅を超えないようにする。
const dateTimeField = `${field} box-border min-w-0 max-w-full appearance-none [&::-webkit-date-and-time-value]:text-left`

export default function MyPage() {
  const { settings, ready, updateTheme } = useThemeSettings()
  const [lightAt, setLightAt] = useState(settings.lightAt)
  const [darkAt, setDarkAt] = useState(settings.darkAt)
  const [saved, setSaved] = useState(false)
  const progress = useProgress()
  const sync = useSync()
  const pwa = usePwa()

  useEffect(() => {
    setLightAt(settings.lightAt)
    setDarkAt(settings.darkAt)
  }, [settings.lightAt, settings.darkAt])

  const sameTime = lightAt === darkAt
  const scheduleChanged = lightAt !== settings.lightAt || darkAt !== settings.darkAt

  return (
    <div>
      <header className="mb-5 sm:mb-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">マイページ</h1>
        <p className="mt-1 text-sm text-muted">表示モードや学習目標を設定できます。</p>
      </header>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="card min-w-0 p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-bold"><Sun size={19} className="text-accent" aria-hidden />カラーモード</h2>
          <p className="mt-1 text-xs text-muted">この端末の表示設定です。</p>
          <fieldset className="mt-4 grid grid-cols-3 gap-2" disabled={!ready}>
            <legend className="sr-only">カラーモード</legend>
            {modes.map(({ value, label, icon: Icon }) => (
              <label key={value} className="relative">
                <input type="radio" name="theme" value={value} checked={settings.mode === value} className="peer sr-only"
                  onChange={() => {
                    setSaved(false)
                    updateTheme({ ...settings, mode: value })
                  }} />
                <span className="flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-line px-1 py-2 text-center text-xs font-semibold text-muted hover:bg-sunken peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent sm:text-sm">
                  <Icon size={19} aria-hidden />{label}
                </span>
              </label>
            ))}
          </fieldset>
          {settings.mode === 'schedule' && (
            <form className="mt-4 border-t border-line pt-4" onSubmit={event => {
              event.preventDefault()
              if (sameTime || !lightAt || !darkAt) return
              updateTheme({ ...settings, lightAt, darkAt })
              setSaved(true)
            }}>
              <p className="text-sm text-muted">端末の時刻に合わせて自動で切り替えます。</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="min-w-0 text-sm font-medium">ライト開始
                  <input className={dateTimeField} type="time" required value={lightAt} onChange={event => {
                    setLightAt(event.target.value)
                    setSaved(false)
                  }} />
                </label>
                <label className="min-w-0 text-sm font-medium">ダーク開始
                  <input className={dateTimeField} type="time" required value={darkAt} onChange={event => {
                    setDarkAt(event.target.value)
                    setSaved(false)
                  }} />
                </label>
              </div>
              {sameTime && <p role="alert" className="mt-2 text-sm text-ng">開始時刻はそれぞれ別の時刻を設定してください。</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button type="submit" disabled={sameTime || !lightAt || !darkAt || !scheduleChanged} className="btn-ghost">切替時刻を保存</button>
                {saved && <span role="status" className="text-sm font-medium text-ok">保存しました</span>}
              </div>
            </form>
          )}
        </section>

        <section className="card min-w-0 p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-bold"><Target size={19} className="text-accent" aria-hidden />学習設定</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="min-w-0 text-sm font-medium">1日の目標
              <select className={field} value={progress.settings.dailyGoal}
                onChange={event => updateSettings({ dailyGoal: Number(event.target.value) })}>
                {DAILY_GOALS.map(goal => <option key={goal} value={goal}>{goal}問</option>)}
              </select>
            </label>
            <label className="min-w-0 text-sm font-medium">受験予定日
              <input type="date" className={dateTimeField} value={progress.settings.examDate ?? ''}
                onChange={event => updateSettings({ examDate: event.target.value || null })} />
            </label>
          </div>
          <Link href="/report" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent hover:underline">
            学習レポートを見る <ArrowRight size={16} aria-hidden />
          </Link>
        </section>

        <section className="card min-w-0 p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-bold"><UserRound size={19} className="text-accent" aria-hidden />アカウントと同期</h2>
          {sync.session && <p className="mt-2 break-all text-sm font-medium">{sync.session.user.email}</p>}
          <p className="mt-1 text-sm text-muted">
            {supabaseEnabled ? 'ログインすると、複数の端末で学習記録を共有できます。' : '学習記録はこの端末に保存されます。'}
          </p>
          {supabaseEnabled && <Link href="/account" className="btn-ghost mt-3">
            {sync.session ? '同期を管理する' : 'ログイン'}<ArrowRight size={16} aria-hidden />
          </Link>}
        </section>

        <section className="card min-w-0 p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-bold"><Download size={19} className="text-accent" aria-hidden />アプリとして使う</h2>
          {pwa.installed ? <p className="mt-1 text-sm text-muted">アプリはインストール済みです。</p> : (
            <>
              <p className="mt-1 text-sm text-muted">インストールすると、PCのアプリ一覧やスマートフォンのホーム画面から起動できます。</p>
              {pwa.canInstall ? (
                <button type="button" onClick={() => void pwa.install()} className="btn-primary mt-3">インストール</button>
              ) : (
                <details className="mt-3 text-sm">
                  <summary className="w-fit cursor-pointer font-semibold text-accent">ブラウザでの追加方法</summary>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
                    <li>PCではブラウザのメニューから「インストール」または「Dockに追加」を選びます。</li>
                    <li>AndroidではChromeのメニューから「ホーム画面に追加」を選びます。</li>
                    <li>iPhone・iPadではSafariの共有メニューから「ホーム画面に追加」を選びます。</li>
                  </ul>
                </details>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
