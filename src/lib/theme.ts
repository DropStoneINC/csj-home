export type ThemeMode = 'light' | 'dark' | 'schedule'
export type ThemeSettings = { mode: ThemeMode; lightAt: string; darkAt: string }

export const THEME_KEY = 'csj-theme-v1'
export const DEFAULT_THEME: ThemeSettings = { mode: 'light', lightAt: '07:00', darkAt: '19:00' }
export const THEME_COLORS = { light: '#eff0f2', dark: '#0e0f11' }

export function parseTheme(raw: string | null, defaults: ThemeSettings): ThemeSettings {
  try {
    const value = JSON.parse(raw ?? 'null')
    if (!value) return defaults
    const validTime = (time: unknown) => typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    const mode = value.mode === 'light' || value.mode === 'dark' || value.mode === 'schedule' ? value.mode : defaults.mode
    const lightAt = validTime(value.lightAt) ? value.lightAt : defaults.lightAt
    const darkAt = validTime(value.darkAt) ? value.darkAt : defaults.darkAt
    return lightAt === darkAt ? { ...defaults, mode } : { mode, lightAt, darkAt }
  } catch {
    return defaults
  }
}

export function resolveTheme(settings: ThemeSettings, now = new Date()): 'light' | 'dark' {
  if (settings.mode !== 'schedule') return settings.mode
  const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0')
  const { lightAt, darkAt } = settings
  const isLight = lightAt < darkAt ? time >= lightAt && time < darkAt : time >= lightAt || time < darkAt
  return isLight ? 'light' : 'dark'
}

// Hydration より前に保存済みの配色を適用し、初回描画のちらつきを防ぐ。
export const themeBootstrap = `try{const theme=(${resolveTheme.toString()})((${parseTheme.toString()})(localStorage.getItem(${JSON.stringify(THEME_KEY)}),${JSON.stringify(DEFAULT_THEME)}));document.documentElement.dataset.theme=theme;document.querySelector('meta[name="theme-color"]')?.setAttribute('content',${JSON.stringify(THEME_COLORS)}[theme]);}catch{}`
