import { Moon, Sun } from 'lucide-react'
import { useSyncExternalStore } from 'react'

// Two-state colour scheme toggle: "follow the system" and "the opposite of the system".
// The choice lives in localStorage and in <meta name="color-scheme">, which the CSS maps to `color-scheme`;
// an inline script in index.html applies it before the first paint.

type Scheme = 'light' | 'dark'
const KEY = 'color-scheme'
const query = () => matchMedia('(prefers-color-scheme: dark)')
const system = (): Scheme => (query().matches ? 'dark' : 'light')
const meta = () => document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')

function stored(): Scheme | null {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  const notify = () => {
    // another tab changed the choice
    meta()?.setAttribute('content', stored() ?? 'light dark')
    listener()
  }
  const media = query()
  media.addEventListener('change', listener)
  window.addEventListener('storage', notify)
  return () => {
    listeners.delete(listener)
    media.removeEventListener('change', listener)
    window.removeEventListener('storage', notify)
  }
}

const rendered = (): Scheme => stored() ?? system()

function toggle() {
  const target: Scheme = rendered() === 'dark' ? 'light' : 'dark'
  try {
    // back to the system's scheme: forget the override instead of pinning it
    if (target === system()) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, target)
  } catch {
    // storage blocked: still switch for this page
  }
  meta()?.setAttribute('content', target === system() ? 'light dark' : target)
  listeners.forEach((listener) => listener())
}

export default function ThemeToggle() {
  const scheme = useSyncExternalStore(subscribe, rendered, () => 'light' as Scheme)
  const next = scheme === 'dark' ? 'light' : 'dark'
  return (
    <button type="button" className="icon-button theme-toggle" onClick={toggle}>
      {scheme === 'dark' ? <Moon aria-hidden="true" size={18} /> : <Sun aria-hidden="true" size={18} />}
      <span className="visually-hidden">Switch to {next} theme</span>
    </button>
  )
}
