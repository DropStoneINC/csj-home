'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type InstallPrompt = Event & {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const PwaContext = createContext({ installed: false, canInstall: false, install: async () => {} })
export const usePwa = () => useContext(PwaContext)

export default function PwaProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const check = () => setInstalled(displayMode.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPrompt(event as InstallPrompt)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPrompt(null)
    }
    check()
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    displayMode.addEventListener('change', check)
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      displayMode.removeEventListener('change', check)
    }
  }, [])

  const install = async () => {
    if (!prompt) return
    setPrompt(null)
    try {
      if ((await prompt.prompt()).outcome === 'accepted') setInstalled(true)
    } catch {
      // The browser menu remains available if the deferred prompt expires.
    }
  }

  return <PwaContext.Provider value={{ installed, canInstall: !installed && !!prompt, install }}>{children}</PwaContext.Provider>
}
