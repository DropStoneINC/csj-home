'use client'
// ログイン中は学習記録を Supabase の study_progress テーブルと同期する
import { useEffect, useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { getSupabase } from './supabase'
import { getProgress, mergeExamDate, mergeProgress, onProgressSaved, replaceProgress, type Progress } from './progress'

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'error'

interface SyncState {
  session: Session | null
  status: SyncStatus
  lastSyncedAt: number | null
  ready: boolean
}

let state: SyncState = { session: null, status: 'off', lastSyncedAt: null, ready: false }
const listeners = new Set<() => void>()
const set = (patch: Partial<SyncState>) => {
  state = { ...state, ...patch }
  listeners.forEach(l => l())
}

export function useSync(): SyncState {
  return useSyncExternalStore(
    l => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
    () => state,
  )
}

let pushTimer: ReturnType<typeof setTimeout> | null = null
let pending = false

/** 保存時もサーバーの受験予定日を確認し、古い端末からの上書きを防ぐ。 */
async function reconcile(mergeAll: boolean) {
  const sb = getSupabase()
  const user = state.session?.user
  if (!sb || !user) return
  set({ status: 'syncing' })
  const isCurrentUser = () => state.session?.user.id === user.id
  try {
    for (let attempt = 0; attempt < 3 && isCurrentUser(); attempt++) {
      const { data: row, error: readError } = await sb
        .from('study_progress').select('data, updated_at').eq('user_id', user.id).maybeSingle()
      if (!isCurrentUser()) return
      if (readError) throw readError

      const local = getProgress()
      const remote = (row?.data ?? {}) as Partial<Progress>
      const merged = mergeAll ? mergeProgress(local, remote) : {
        ...local, settings: { ...local.settings, ...mergeExamDate(local.settings, remote.settings) },
      }
      const updatedAt = Math.max(Date.now(), row ? Date.parse(row.updated_at) + 1 : 0)
      const payload = { user_id: user.id, exam: 'sg', data: merged, updated_at: new Date(updatedAt).toISOString() }
      // 読み取り後に別端末で更新された場合は、最新の行を取得してやり直す。
      const table = sb.from('study_progress')
      const { data: saved, error: writeError } = await (row
        ? table.update(payload).eq('user_id', user.id).eq('updated_at', row.updated_at)
        : table.insert(payload)
      ).select('user_id').maybeSingle()
      if (!isCurrentUser()) return
      if (!row && writeError?.code === '23505') continue
      if (writeError) throw writeError
      if (!saved) continue

      const current = getProgress()
      const exam = mergeExamDate(current.settings, merged.settings)
      if (mergeAll && current === local) replaceProgress(merged)
      else if (exam.examDate !== current.settings.examDate || exam.examDateUpdatedAt !== current.settings.examDateUpdatedAt) {
        replaceProgress({ ...current, settings: { ...current.settings, ...exam } })
      }
      set({ status: 'synced', lastSyncedAt: Date.now() })
      return
    }
    if (isCurrentUser()) set({ status: 'error' })
  } catch (error) {
    if (!isCurrentUser()) return
    console.error('study progress sync failed', error)
    set({ status: 'error' })
  }
}

function flush() {
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = null
  if (pending) {
    pending = false
    return reconcile(false)
  }
}

let started = false

/** アプリ起動時に1回だけ呼ぶ */
export function useSyncEngine() {
  useEffect(() => {
    const sb = getSupabase()
    if (!sb || started) {
      set({ ready: true })
      return
    }
    started = true

    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      const prevUser = state.session?.user.id
      set({ session, ready: true, status: session ? state.status : 'off' })
      if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && prevUser !== session.user.id) {
        // コールバック内で await しない（supabase-js のデッドロック回避）
        setTimeout(() => void reconcile(true), 0)
      }
    })

    const off = onProgressSaved(() => {
      if (!state.session) return
      pending = true
      if (pushTimer) clearTimeout(pushTimer)
      pushTimer = setTimeout(flush, 1500)
    })

    const onFocus = () => {
      if (state.session && state.status !== 'syncing') void reconcile(true)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
      else onFocus()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', flush)
    window.addEventListener('focus', onFocus)

    return () => {
      sub.subscription.unsubscribe()
      off()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('focus', onFocus)
      started = false
    }
  }, [])
}

export async function signInWithEmail(email: string) {
  const sb = getSupabase()
  if (!sb) throw new Error('同期機能が設定されていません。')
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${window.location.origin}/account`, shouldCreateUser: true },
  })
  if (error) throw error
}

export async function signOut() {
  await flush()
  const sb = getSupabase()
  await sb?.auth.signOut()
  set({ session: null, status: 'off', lastSyncedAt: null })
}

export async function syncNow() {
  await reconcile(true)
}
