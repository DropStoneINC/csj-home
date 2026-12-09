'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { DEFAULT_THEME, THEME_COLORS, THEME_KEY, parseTheme, resolveTheme, type ThemeSettings } from '@/lib/theme'

const ThemeContext = createContext<{
  settings: ThemeSettings
  ready: boolean
  updateTheme: (value: ThemeSettings) => void
}>({ settings: DEFAULT_THEME, ready: false, updateTheme: () => {} })

export const useThemeSettings = () => useContext(ThemeContext)

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(DEFAULT_THEME)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      setSettings(parseTheme(localStorage.getItem(THEME_KEY), DEFAULT_THEME))
    } catch {}
    setReady(true)

    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_KEY || event.key === null) {
        setSettings(parseTheme(event.key === null ? null : event.newValue, DEFAULT_THEME))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (!ready) return
    let timer: number | undefined
    const apply = () => {
      const now = new Date()
      const theme = resolveTheme(settings, now)
      document.documentElement.dataset.theme = theme
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
      window.clearTimeout(timer)
      if (settings.mode === 'schedule') {
        timer = window.setTimeout(apply, 60_000 - (now.getTime() % 60_000))
      }
    }
    apply()
    window.addEventListener('focus', apply)
    document.addEventListener('visibilitychange', apply)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', apply)
      document.removeEventListener('visibilitychange', apply)
    }
  }, [ready, settings])

  const updateTheme = (value: ThemeSettings) => {
    setSettings(value)
    try {
      localStorage.setItem(THEME_KEY, JSON.stringify(value))
    } catch {}
  }

  return <ThemeContext.Provider value={{ settings, ready, updateTheme }}>{children}</ThemeContext.Provider>
}
