// Vite plugin that turns timelines/<slug>.json into the site's data and pages:
//   data/index.json          list of TimelineSummary, numbered in chronological order
//   data/<slug>.json         the validated timeline as plain JSON (without `$schema`), events sorted by date
//   <slug>/index.html        the app's index.html with the timeline's title, description and Open Graph tags,
//   <slug>/axis/index.html   so every timeline is a real page (HTTP 200 on GitHub Pages, proper link previews)
//   404.html                 SPA fallback for any other deep link
// `vite build` fails when a timeline has errors; `vite dev` serves the data from memory, reloads on changes in the
// timelines folder and shows the errors in the overlay (invalid timelines are left out).
import { resolve, sep } from 'node:path'
import type { Plugin, Rollup, ViteDevServer } from 'vite'
import { summarize } from '../src/model/summary.ts'
import { toValue } from '../src/model/time.ts'
import { sortEvents } from '../src/model/timeline.ts'
import type { Timeline } from '../src/model/timeline.gen.ts'
import { countIssues, formatReport, loadTimelines, type TimelineResult } from './load-timelines.ts'

type Valid = { slug: string; timeline: Timeline }

const validTimelines = (results: TimelineResult[]): Valid[] =>
  results.flatMap(({ slug, timeline, errors }) => (timeline && !errors.length ? [{ slug, timeline }] : []))

/** Every JSON file published under `data/`, keyed by its path relative to `data/`. */
export function dataFiles(results: TimelineResult[]): Map<string, string> {
  const valid = validTimelines(results)
  // the shelf runs in chronological order of start, and each timeline is numbered by its place on it
  const index = valid
    .map(({ slug, timeline }) => summarize(slug, timeline))
    .sort((a, b) => toValue(a.start) - toValue(b.start) || a.title.localeCompare(b.title))
    .map((summary, i) => ({ ...summary, volume: i + 1 }))
  const files = new Map([['index.json', JSON.stringify(index)]])
  for (const { slug, timeline } of valid) {
    // `$schema` is a path for editors, meaningless once published.
    const published = { ...timeline, $schema: undefined, events: sortEvents(timeline.events) }
    files.set(`${slug}.json`, JSON.stringify(published))
  }
  return files
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The first paragraph of the description, cut at about 200 characters, for meta tags. */
function summaryText(timeline: Timeline): string {
  const text = (timeline.subtitle ? `${timeline.subtitle}. ` : '') + (timeline.description?.split(/\n\s*\n/)[0] ?? '')
  return text.length > 200 ? `${text.slice(0, 199).replace(/\s+\S*$/, '')}…` : text
}

/** The app's index.html with the timeline's title and meta tags. */
export function timelinePage(html: string, { timeline }: Valid, base: string): string {
  const title = `${timeline.title} · Timeline`
  const description = summaryText(timeline) || timeline.title
  const image = timeline.cover && (/^https?:\/\//.test(timeline.cover.src) ? timeline.cover.src : `${base}${timeline.cover.src}`)
  const meta = [
    `<meta property="og:type" content="article" />`,
    `<meta property="og:title" content="${escapeHtml(timeline.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    image ? `<meta property="og:image" content="${escapeHtml(image)}" />` : '',
    timeline.accent ? `<meta name="theme-color" content="${timeline.accent}" />` : '',
  ].filter(Boolean)
  return html
    .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${escapeHtml(description)}$2`)
    .replace('</head>', `    ${meta.join('\n    ')}\n  </head>`)
}

export default function timelines({ dir = 'timelines' } = {}): Plugin {
  let timelinesDir = ''
  let schemaDir = ''
  let base = '/'
  let isBuild = false
  let results: TimelineResult[] = []

  function serve(server: ViteDevServer) {
    const prefix = `${server.config.base}data/`
    let files = new Map<string, string>()
    const load = () => {
      results = loadTimelines(timelinesDir)
      files = dataFiles(results)
      const { logger } = server.config
      if (countIssues(results, 'errors')) logger.error(`Invalid timelines:\n${formatReport(results)}`)
      else if (countIssues(results, 'warnings')) logger.warn(formatReport(results))
      else logger.info(`${results.length} timeline(s) loaded`, { timestamp: true })
    }
    const showErrors = () => {
      if (!countIssues(results, 'errors')) return
      server.ws.send({ type: 'error', err: { message: formatReport(results), stack: '', plugin: 'timelines' } })
    }

    load()
    // After a reload the page connects again and gets the overlay with the current errors.
    server.ws.on('connection', showErrors)
    server.watcher.add([timelinesDir, schemaDir])
    // One save fires several events (add, change, unlink…): reload once they settle.
    let timer: ReturnType<typeof setTimeout> | undefined
    server.watcher.on('all', (_event, file) => {
      if (!file.startsWith(timelinesDir + sep)) return
      clearTimeout(timer)
      timer = setTimeout(() => {
        load()
        server.ws.send({ type: 'full-reload' })
      }, 100)
    })
    server.middlewares.use((req, res, next) => {
      const pathname = decodeURIComponent(new URL(req.url ?? '', 'http://localhost').pathname)
      if (!pathname.startsWith(prefix)) return next()
      const source = files.get(pathname.slice(prefix.length))
      if (source === undefined) {
        res.statusCode = 404
        return res.end('Not found')
      }
      res.setHeader('Content-Type', 'application/json')
      res.end(source)
    })
  }

  return {
    name: 'timelines',
    enforce: 'post',
    configResolved(config) {
      timelinesDir = resolve(config.root, dir)
      schemaDir = resolve(config.root, 'schema')
      base = config.base
      isBuild = config.command === 'build'
    },
    configureServer: serve,
    buildStart() {
      if (!isBuild) return
      results = loadTimelines(timelinesDir)
      if (countIssues(results, 'errors')) this.error(`Invalid timelines:\n${formatReport(results)}`)
      if (countIssues(results, 'warnings')) this.warn(formatReport(results))
      if (!results.length) this.warn(`no timelines found in ${timelinesDir}`)
    },
    generateBundle(_options, bundle) {
      for (const [path, source] of dataFiles(results)) {
        this.emitFile({ type: 'asset', fileName: `data/${path}`, source })
      }
      const index = bundle['index.html'] as Rollup.OutputAsset | undefined
      if (!index) return this.error('index.html is missing from the bundle')
      const html = String(index.source)
      this.emitFile({ type: 'asset', fileName: '404.html', source: html })
      for (const valid of validTimelines(results)) {
        const page = timelinePage(html, valid, base)
        this.emitFile({ type: 'asset', fileName: `${valid.slug}/index.html`, source: page })
        this.emitFile({ type: 'asset', fileName: `${valid.slug}/axis/index.html`, source: page })
      }
    },
  }
}
