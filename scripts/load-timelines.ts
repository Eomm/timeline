// Loads every timelines/<slug>.json: parse, schema and semantic checks. Shared by check:timelines and the Vite plugin.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import { checkTimeline } from '../src/model/checks.ts'
import { formatIssue, type Issue } from '../src/model/issues.ts'
import type { Timeline } from '../src/model/timeline.gen.ts'
import { validateTimeline } from '../src/model/validate.ts'

export interface TimelineResult {
  slug: string
  /** Absolute path of the timeline file. */
  file: string
  /** The parsed timeline, when it is schema-valid (it may still have errors from the checks). */
  timeline?: Timeline
  errors: Issue[]
  warnings: Issue[]
}

const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/

export function loadTimeline(file: string): TimelineResult {
  const result: TimelineResult = { slug: basename(file, '.json'), file, errors: [], warnings: [] }
  const fail = (message: string) => ({ ...result, errors: [{ path: '', message }] })
  if (!slugPattern.test(result.slug)) {
    return fail('the file name is the URL: use lowercase letters, digits and dashes (e.g. "italian-front-ww1.json")')
  }
  let data: unknown
  try {
    data = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    return fail(`cannot parse: ${(error as Error).message}`)
  }
  const validation = validateTimeline(data)
  // Semantic checks assume a schema-valid timeline.
  if (!validation.ok) return { ...result, errors: validation.issues }
  const { errors, warnings } = checkTimeline(validation.timeline)
  return { ...result, timeline: validation.timeline, errors, warnings }
}

/** Loads every `*.json` of `dir`, sorted by slug. */
export function loadTimelines(dir: string): TimelineResult[] {
  const root = resolve(dir)
  if (!existsSync(root)) return []
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name)
    .sort()
    .map((name) => loadTimeline(join(root, name)))
}

export const countIssues = (results: TimelineResult[], kind: 'errors' | 'warnings') =>
  results.reduce((count, result) => count + result[kind].length, 0)

/** The check:timelines report: one block per timeline and a summary line. */
export function formatReport(results: TimelineResult[]): string {
  const lines: string[] = []
  for (const { file, errors, warnings } of results) {
    const status = errors.length ? `${errors.length} error(s)` : 'ok'
    const shown = relative(process.cwd(), file)
    lines.push(`${shown.startsWith('..') ? file : shown}: ${status}, ${warnings.length} warning(s)`)
    for (const issue of errors) lines.push(`  error    ${formatIssue(issue)}`)
    for (const issue of warnings) lines.push(`  warning  ${formatIssue(issue)}`)
  }
  const summary = `${countIssues(results, 'errors')} error(s), ${countIssues(results, 'warnings')} warning(s)`
  lines.push('', `${results.length} timeline(s) checked: ${summary}`)
  return lines.join('\n')
}
