import { useEffect, type ReactNode } from 'react'
import { usePreferencesStore } from '../stores/preferences-store'

type ThemeProviderProps = {
  readonly children: ReactNode
}

function resolveTheme(theme: 'dark' | 'light' | 'system'): 'dark' | 'light' {
  if (theme !== 'system') return theme
  if (typeof window === 'undefined') return 'dark'
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const theme = usePreferencesStore((s) => s.preferences.theme)

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', resolveTheme(theme))

    if (theme !== 'system') return

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => root.setAttribute('data-theme', resolveTheme('system'))
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme])

  return <>{children}</>
}
