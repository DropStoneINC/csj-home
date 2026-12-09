'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import clsx from 'clsx'
import { Home, BookOpen, Timer, RotateCcw, UserRound, ChartNoAxesColumnIncreasing, Menu, Bell, Cloud, CloudOff } from 'lucide-react'
import AppLogo from '@/components/AppLogo'
import { useSync, useSyncEngine } from '@/lib/sync'
import { LATEST_UPDATE_ID } from '@/data/updates'
import Announcements, { type PublicAnnouncement } from './Announcements'
import FeedbackButton from './FeedbackButton'
import { supabaseEnabled } from '@/lib/supabase'

const NAV = [
  { href: '/', label: 'ホーム', icon: Home, mobile: 'ホーム' },
  { href: '/practice', label: '分野別演習', icon: BookOpen, mobile: '演習' },
  { href: '/mock', label: '模擬試験', icon: Timer, mobile: null },
  { href: '/review', label: '復習・記録', icon: RotateCcw, mobile: null },
  { href: '/report', label: '学習レポート', icon: ChartNoAxesColumnIncreasing, mobile: 'レポート' },
  { href: '/updates', label: 'お知らせ', icon: Bell, mobile: 'お知らせ' },
  { href: '/mypage', label: 'マイページ', icon: UserRound, mobile: 'マイページ' },
]

const UPDATE_READ_KEY = 'csj-last-seen-update'

function UpdateBadge() {
  return (
    <>
      <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full border border-surface bg-accent" aria-hidden />
      <span className="sr-only">新着あり</span>
    </>
  )
}

export default function AppShell({ children, announcements }: { children: React.ReactNode; announcements: PublicAnnouncement[] }) {
  const pathname = usePathname()
  useSyncEngine()
  const sync = useSync()
  const [hasUnreadUpdates, setHasUnreadUpdates] = useState(false)

  useEffect(() => {
    if (!LATEST_UPDATE_ID) return
    const viewingUpdates = pathname === '/updates'
    try {
      if (viewingUpdates) {
        localStorage.setItem(UPDATE_READ_KEY, LATEST_UPDATE_ID)
        setHasUnreadUpdates(false)
      } else {
        setHasUnreadUpdates(localStorage.getItem(UPDATE_READ_KEY) !== LATEST_UPDATE_ID)
      }
    } catch {
      setHasUnreadUpdates(!viewingUpdates)
    }
  }, [pathname])

  if (pathname === '/admin' || pathname.startsWith('/admin/')) return <>{children}</>
  if (pathname === '/quiz') return <main className="mx-auto min-h-dvh w-full max-w-4xl px-4 py-4">{children}</main>

  const active = (href: string) =>
    pathname === href || pathname.startsWith(href + '/') || (href === '/mypage' && pathname === '/account')
  const navLinks = NAV.map(({ href, icon: Icon, label }) => (
    <Link
      key={href}
      href={href}
      aria-current={active(href) ? 'page' : undefined}
      className={clsx(
        'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
        active(href) ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-sunken hover:text-ink',
      )}
    >
      <span className="relative shrink-0">
        <Icon className="h-[18px] w-[18px]" aria-hidden />
        {href === '/updates' && hasUnreadUpdates && <UpdateBadge />}
      </span>
      {label}
    </Link>
  ))

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line bg-surface px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-2 px-2 text-lg font-bold">
          <AppLogo />CSJ 資格ラボ
        </Link>
        <nav aria-label="メインメニュー" className="space-y-1">{navLinks}</nav>
        {supabaseEnabled && sync.ready && (
          <Link href="/account" className="mt-auto flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-sunken hover:text-ink">
            {sync.status === 'error' ? <CloudOff size={18} aria-hidden /> : <Cloud size={18} aria-hidden />}
            {sync.session ? 'アカウントと同期' : 'ログイン'}
          </Link>
        )}
      </aside>

      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-bold"><AppLogo />CSJ 資格ラボ</Link>
          <details key={pathname} className="relative" onKeyDown={event => {
            if (event.key === 'Escape' && event.currentTarget.open) {
              event.currentTarget.open = false
              event.currentTarget.querySelector('summary')?.focus()
            }
          }}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-muted hover:bg-sunken [&::-webkit-details-marker]:hidden">
              <Menu size={19} aria-hidden />メニュー
            </summary>
            <nav aria-label="全メニュー" className="absolute right-0 top-full mt-2 w-52 space-y-1 rounded-2xl border border-line bg-surface p-2 shadow-xl" onClick={event => {
              const menu = event.currentTarget.closest('details')
              if (menu && event.target instanceof Element && event.target.closest('a')) menu.open = false
            }}>
              {navLinks}
            </nav>
          </details>
        </div>
      </header>

      <div className="min-w-0">
        <main id="main-content" className={clsx(
          'mx-auto w-full px-4 py-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-9',
          pathname === '/report' || pathname === '/mypage' ? 'max-w-6xl' : 'max-w-4xl',
        )}>
          <Announcements items={announcements} />
          {children}
          <footer className="mt-12 flex justify-center border-t border-line pt-6">
            <FeedbackButton />
          </footer>
        </main>
      </div>

      <nav aria-label="主要ページ" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 px-2">
          {NAV.filter(item => item.mobile).map(({ href, mobile, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined} className={clsx(
              'my-1 flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold',
              active(href) ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-sunken',
            )}>
              <span className="relative">
                <Icon className="h-5 w-5" aria-hidden />
                {href === '/updates' && hasUnreadUpdates && <UpdateBadge />}
              </span>
              {mobile}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
