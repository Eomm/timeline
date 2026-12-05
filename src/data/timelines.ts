// Runtime access to the data published by scripts/vite-plugin-timelines.ts under `<base>data/`.
// The only place that knows where timelines come from. The data was validated at build time.
import type { TimelineSummary } from '../model/summary.ts'
import type { Timeline } from '../model/timeline.gen.ts'

const dataUrl = (path: string) => `${import.meta.env.BASE_URL}data/${path}`

/** The requested data does not exist (HTTP 404). */
export class NotFoundError extends Error {
  name = 'NotFoundError'
}

const cache = new Map<string, Promise<unknown>>()

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(dataUrl(path))
  if (!response.ok && response.status !== 404) throw new Error(`Cannot load ${path}: HTTP ${response.status}`)
  // A server with an SPA fallback (e.g. `vite preview`, GitHub Pages' 404.html) answers a missing file with HTML.
  if (response.status === 404 || !response.headers.get('Content-Type')?.includes('json')) {
    throw new NotFoundError(`Not found: ${path}`)
  }
  return (await response.json()) as T
}

/** Fetches once per page load; a failed request is retried next time. */
function getJson<T>(path: string): Promise<T> {
  let pending = cache.get(path) as Promise<T> | undefined
  if (!pending) {
    pending = fetchJson<T>(path)
    pending.catch(() => cache.delete(path))
    cache.set(path, pending)
  }
  return pending
}

export const loadIndex = () => getJson<TimelineSummary[]>('index.json')

export const loadTimeline = (slug: string) => getJson<Timeline>(`${encodeURIComponent(slug)}.json`)

/** URL of an image: absolute http(s) URLs are kept, other paths point into the site's public folder. */
export const resolveAsset = (src: string) => (/^https?:\/\//.test(src) ? src : `${import.meta.env.BASE_URL}${src.replace(/^\.?\//, '')}`)
