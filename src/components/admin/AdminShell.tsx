'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import clsx from 'clsx'
import {
  BarChart3,
  ExternalLink,
  FileQuestion,
  Flag,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquarePlus,
  UserRound,
  X,
} from 'lucide-react'
import AppLogo from '@/components/AppLogo'
import { getBrowserSupabase } from '@/lib/supabaseBrowser'

const NAV = [
  { href: '/admin', label: 'ダッシュボード', icon: LayoutDashboard },
  { href: '/admin/analytics', label: 'アナリティクス', icon: BarChart3 },
  { href: '/admin/questions', label: '問題管理', icon: FileQuestion },
  { href: '/admin/reports', label: '誤り報告', icon: Flag },
  { href: '/admin/feedback', label: 'ご意見', icon: MessageSquarePlus },
  { href: '/admin/announcements', label: 'お知らせ', icon: Megaphone },
]

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => setMenuOpen(false), [pathname])
  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])

  if (pathname === '/admin/login') return <>{children}</>
  const active = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href))

  async function logout() {
    await getBrowserSupabase()?.auth.signOut().catch(() => {})
    window.location.href = '/admin/login'
  }

  const sidebar = (
    <>
      <div className="flex h-16 items-center border-b border-line px-5">
        <Link href="/admin" className="flex min-w-0 items-center gap-2.5 font-bold">
          <AppLogo />
          <span className="truncate">CSJ 資格ラボ</span>
          <span className="rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-semibold text-bg">管理</span>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="管理メニュー">
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">メニュー</p>
        {NAV.map(n => (
          <Link
            key={n.href}
            href={n.href}
            className={clsx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              active(n.href) ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-sunken hover:text-ink',
            )}
          >
            <n.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
            <span>{n.label}</span>
          </Link>
        ))}
      </nav>

      <div className="space-y-1 border-t border-line p-3">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-sunken hover:text-ink">
          <ExternalLink className="h-[18px] w-[18px]" aria-hidden />
          アプリを開く
        </Link>
        <Link
          href="/admin/account"
          className={clsx(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
            pathname === '/admin/account' ? 'bg-accent-soft font-medium text-accent' : 'text-muted hover:bg-sunken hover:text-ink',
          )}
        >
          <UserRound className="h-[18px] w-[18px]" aria-hidden />
          アカウント
        </Link>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-muted hover:bg-sunken hover:text-ink">
          <LogOut className="h-[18px] w-[18px]" aria-hidden />
          ログアウト
        </button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        {sidebar}
      </aside>

      <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/admin" className="flex min-w-0 items-center gap-2 font-bold">
            <AppLogo />
            <span className="truncate">CSJ 資格ラボ</span>
            <span className="rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-semibold text-bg">管理</span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="rounded-lg p-2 text-muted hover:bg-sunken hover:text-ink"
            aria-label="管理メニューを開く"
            aria-expanded={menuOpen}
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="管理メニュー">
          <button className="absolute inset-0 bg-ink/45" onClick={() => setMenuOpen(false)} aria-label="管理メニューを閉じる" />
          <aside className="absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col bg-surface shadow-2xl">
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-lg p-2 text-muted hover:bg-sunken hover:text-ink"
              aria-label="管理メニューを閉じる"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <main className="mx-auto max-w-[1600px] px-4 py-6 pb-16 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  )
}

/** 読み込み・エラー・未設定の表示 */
export function LoadState({ loading, error }: { loading: boolean; error: { message: string; code?: string } | null }) {
  if (error?.code === 'not_configured') {
    return (
      <div className="card p-6">
        <h2 className="font-bold">データベースが未設定です</h2>
        <p className="mt-2 text-sm text-muted">{error.message}</p>
        <p className="mt-2 text-sm text-muted">
          手順は README の「運用者用管理画面」を参照してください。
        </p>
      </div>
    )
  }
  if (error) return <div className="card border-ng/40 bg-ng-soft p-4 text-sm text-ng" role="alert">{error.message}</div>
  if (loading) return <div className="card animate-pulse p-6 text-sm text-muted">読み込み中…</div>
  return null
}
