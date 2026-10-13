import { createContext, useContext, useEffect, useState } from 'react'

export type Theme = 'light' | 'dark' | 'system'
export type AccentColor = 'default' | 'blue' | 'green' | 'purple' | 'orange' | 'rose'

export const accentColors: { value: AccentColor; label: string; swatch: string }[] = [
  { value: 'default', label: 'Default', swatch: 'oklch(0.556 0 0)' },
  { value: 'blue', label: 'Blue', swatch: 'oklch(0.55 0.22 264)' },
  { value: 'green', label: 'Green', swatch: 'oklch(0.55 0.18 145)' },
  { value: 'purple', label: 'Purple', swatch: 'oklch(0.55 0.22 300)' },
  { value: 'orange', label: 'Orange', swatch: 'oklch(0.65 0.19 55)' },
  { value: 'rose', label: 'Rose', swatch: 'oklch(0.55 0.22 10)' },
]

type ThemeContextValue = {
  theme: Theme
  resolvedTheme: 'light' | 'dark'
  setTheme: (theme: Theme) => void
  accent: AccentColor
  setAccent: (accent: AccentColor) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(
    () => (localStorage.getItem('theme') as Theme) ?? 'system'
  )
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(
    () => (theme === 'system' ? getSystemTheme() : theme)
  )
  const [accent, setAccentState] = useState<AccentColor>(
    () => (localStorage.getItem('accentColor') as AccentColor) ?? 'default'
  )

  useEffect(() => {
    if (accent === 'default') {
      document.documentElement.removeAttribute('data-accent')
    } else {
      document.documentElement.setAttribute('data-accent', accent)
    }
    localStorage.setItem('accentColor', accent)
  }, [accent])

  useEffect(() => {
    const apply = (t: Theme) => {
      const resolved = t === 'system' ? getSystemTheme() : t
      document.documentElement.classList.remove('light', 'dark')
      document.documentElement.classList.add(resolved)
      setResolvedTheme(resolved)
    }

    apply(theme)
    localStorage.setItem('theme', theme)

    if (theme === 'system') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)')
      const handler = () => apply('system')
      mql.addEventListener('change', handler)
      return () => mql.removeEventListener('change', handler)
    }
  }, [theme])

  const setTheme = (t: Theme) => setThemeState(t)
  const setAccent = (a: AccentColor) => setAccentState(a)

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, accent, setAccent }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
