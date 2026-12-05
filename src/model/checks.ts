// Semantic checks that JSON Schema can't express. They run on a schema-valid timeline.
import { contrast, spineInk } from '../lib/color.ts'
import { formatPath, type Issue } from './issues.ts'
import { monthDayProblem, pointProblem } from './time.ts'
import { eventSpan, periodSpan } from './timeline.ts'
import type { Timeline } from './timeline.gen.ts'

export interface CheckResult {
  errors: Issue[]
  warnings: Issue[]
}

export function checkTimeline(timeline: Timeline): CheckResult {
  const errors: Issue[] = []
  const warnings: Issue[] = []
  const error = (path: (string | number)[], message: string) => errors.push({ path: formatPath(path), message })
  const warn = (path: (string | number)[], message: string) => warnings.push({ path: formatPath(path), message })

  const categories = timeline.categories ?? []
  const periods = timeline.periods ?? []
  const yearly = timeline.yearly ?? []

  // Unique ids per list (events and yearly share the `?event=` namespace)
  const unique = (items: { id: string }[], key: string, seen = new Map<string, string>()) => {
    items.forEach(({ id }, index) => {
      const where = `${key}[${index}]`
      if (seen.has(id)) error([key, index, 'id'], `duplicate id "${id}" (also used by ${seen.get(id)})`)
      else seen.set(id, where)
    })
    return seen
  }
  unique(categories, 'categories')
  unique(periods, 'periods')
  unique(yearly, 'yearly', unique(timeline.events, 'events'))

  // Real dates and ordered spans
  const checkSpan = (path: (string | number)[], item: { date?: string; start?: string; end?: string }) => {
    let valid = true
    for (const key of ['date', 'start', 'end'] as const) {
      const value = item[key]
      const problem = value === undefined ? undefined : pointProblem(value)
      if (problem) {
        error([...path, key], problem)
        valid = false
      }
    }
    if (valid && item.start && item.end) {
      const span = eventSpan(item)
      if (span.to <= span.from || eventSpan({ date: item.end }).from < span.from) {
        error([...path, 'end'], `"${item.end}" is before the start "${item.start}"`)
      }
    }
    return valid
  }

  const validPeriods = periods.filter((period, index) => checkSpan(['periods', index], period))

  const categoryIds = new Set(categories.map((c) => c.id))
  const periodIds = new Set(periods.map((p) => p.id))

  timeline.events.forEach((event, index) => {
    const path = ['events', index]
    const valid = checkSpan(path, event)
    if (event.category && !categoryIds.has(event.category)) error([...path, 'category'], `unknown category "${event.category}"`)
    if (event.period && !periodIds.has(event.period)) error([...path, 'period'], `unknown period "${event.period}"`)
    if (event.image && !event.image.alt) warn([...path, 'image', 'alt'], 'empty alt: describe the image unless it is purely decorative')
    if (valid && !event.period && validPeriods.length) {
      const { from } = eventSpan(event)
      const inside = validPeriods.some((period) => {
        const span = periodSpan(period)
        return from >= span.from && from < span.to
      })
      if (!inside) warn(path, `"${event.title}" is outside every period`)
    }
  })

  yearly.forEach((item, index) => {
    const problem = monthDayProblem(item.date)
    if (problem) error(['yearly', index, 'date'], problem)
    if (item.since) {
      const sinceProblem = pointProblem(item.since)
      if (sinceProblem) error(['yearly', index, 'since'], sinceProblem)
    }
    if (item.category && !categoryIds.has(item.category)) error(['yearly', index, 'category'], `unknown category "${item.category}"`)
  })

  if (timeline.cover && !timeline.cover.alt) warn(['cover', 'alt'], 'empty alt: describe the image unless it is purely decorative')

  // The spine's lettering (gilt or ink, whichever reads better) must stay legible on the accent cloth.
  if (timeline.accent) {
    const ratio = contrast(timeline.accent, spineInk(timeline.accent))
    if (ratio < 4.5) {
      warn(['accent'], `"${timeline.accent}" leaves the spine lettering at ${ratio.toFixed(1)}:1 (needs 4.5:1): use a darker or a lighter tone`)
    }
  }

  return { errors, warnings }
}
