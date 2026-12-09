'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import clsx from 'clsx'
import { Home, BookOpen, Timer, RotateCcw, Bell, Cloud, CloudOff, UserRound } from 'lucide-react'
import AppLogo from '@/components/AppLogo'
import { useSync, useSyncEngine } from '@/lib/sync'
import { LATEST_UPDATE_ID } from '@/data/updates'
import Announcements, { type PublicAnnouncement } from './Announcements'
import FeedbackButton from './FeedbackButton'
import { supabaseEnabled } from '@/lib/supabase'

const NAV = [
  { href: '/', label: 'ホーム', icon: Home },
  { href: '/practice', label: '分野別演習', icon: BookOpen },
  { href: '/mock', label: '模擬試験', icon: Timer },
  { href: '/review', label: '復習・記録', icon: RotateCcw },
  { href: '/updates', label: 'お知らせ', icon: Bell },
]

const UPDATE_READ_KEY = 'csj-last-seen-update'

export default function AppShell({ children, announcements }: { children: React.ReactNode; announcements: PublicAnnouncement[] }) {
  const pathname = usePathname()
  useSyncEngine()
  const sync = useSync()
  const [hasUnreadUpdates, setHasUnreadUpdates] = useState(false)

  useEffect(() => {
    if (!LATEST_UPDATE_ID) return
    const viewingUpdates = pathname.startsWith('/updates')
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

  // 管理画面は独自のレイアウトを使う（フックより後で分岐する）
  if (pathname.startsWith('/admin')) return <>{children}</>
  // 問題を解いている間はナビを隠して集中できるようにする
  const focus = pathname.startsWith('/quiz')
  const active = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

  return (
    <div className="flex min-h-screen flex-col">
      {!focus && (
        <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 font-bold">
              <AppLogo />
              <span>CSJ 資格ラボ</span>
            </Link>
            <div className="flex items-center gap-1">
            <nav className="hidden gap-1 sm:flex" aria-label="メイン">
              {NAV.map(n => (
                <Link
                  key={n.href}
                  href={n.href}
                  className={clsx(
                    'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    active(n.href) ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink',
                  )}
                >
                  <span className="relative">
                    {n.label}
                    {n.href === '/updates' && hasUnreadUpdates && (
                      <>
                        <span className="absolute -right-2 -top-0.5 h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
                        <span className="sr-only">新着あり</span>
                      </>
                    )}
                  </span>
                </Link>
              ))}
            </nav>
            {supabaseEnabled && sync.ready && (
              <Link
                href="/account"
                className={clsx(
                  'ml-1 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  active('/account') ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink',
                )}
                title={sync.session ? `${sync.session.user.email} でログイン中` : 'ログインして端末間で同期'}
              >
                {sync.session ? (
                  sync.status === 'error' ? <CloudOff className="h-4 w-4 text-ng" aria-hidden /> : <Cloud className="h-4 w-4 text-ok" aria-hidden />
                ) : (
                  <UserRound className="h-4 w-4" aria-hidden />
                )}
                <span>{sync.session ? '同期中' : 'ログイン'}</span>
              </Link>
            )}
            </div>
          </div>
        </header>
      )}
      <main className={clsx('mx-auto w-full max-w-4xl flex-1 px-4', focus ? 'py-4' : 'py-6 pb-28 sm:pb-10')}>
        {!focus && <Announcements items={announcements} />}
        {children}
        {!focus && (
          <footer className="mt-12 flex justify-center border-t border-line pt-6">
            <FeedbackButton />
          </footer>
        )}
      </main>
      {!focus && (
        <nav
          className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
          aria-label="メイン"
        >
          <div className="grid grid-cols-5">
            {NAV.map(n => (
              <Link
                key={n.href}
                href={n.href}
                className={clsx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium', active(n.href) ? 'text-accent' : 'text-muted')}
              >
                <span className="relative">
                  <n.icon className="h-5 w-5" aria-hidden />
                  {n.href === '/updates' && hasUnreadUpdates && (
                    <>
                      <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full border border-surface bg-accent" aria-hidden />
                      <span className="sr-only">新着あり</span>
                    </>
                  )}
                </span>
                {n.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
