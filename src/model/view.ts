// What the pages need from a timeline, computed once: spans, categories with colours, periods, the domain.
import { formatPoint, formatRange } from './time.ts'
import { eventSpan, periodOf, periodSpan, type Span } from './timeline.ts'
import type { Category, Event, Period, Timeline, YearlyEvent } from './timeline.gen.ts'

/** Marker colours for categories that don't set one (mid-tone, distinct, readable as fills on both grounds). */
const fallbackColors = ['#3b6fb6', '#c4372b', '#2f8a6a', '#d08a1e', '#6b4fa0', '#8a6a1f', '#1f7f8a', '#a3406f']

export interface CategoryView extends Category {
  color: string
}

export interface PeriodView extends Period {
  span: Span
}

export interface EventView extends Event {
  span: Span
  categoryView?: CategoryView
  periodView?: PeriodView
}

export interface TimelineView {
  timeline: Timeline
  locale: string
  categories: CategoryView[]
  periods: PeriodView[]
  /** Sorted by date (the published file is already sorted). */
  events: EventView[]
  yearly: YearlyEvent[]
  /** First and last axis value of the whole timeline. */
  domain: [number, number]
}

export function timelineView(timeline: Timeline): TimelineView {
  const categories = (timeline.categories ?? []).map((category, index) => ({
    ...category,
    color: category.color ?? fallbackColors[index % fallbackColors.length],
  }))
  const periods = (timeline.periods ?? []).map((period) => ({ ...period, span: periodSpan(period) }))
  const events = timeline.events.map((event) => {
    const period = periodOf(event, periods)
    return {
      ...event,
      span: eventSpan(event),
      categoryView: categories.find((category) => category.id === event.category),
      periodView: period && periods.find((p) => p.id === period.id),
    }
  })
  const spans = [...events.map((e) => e.span), ...periods.map((p) => p.span)]
  const domain: [number, number] = [Math.min(...spans.map((s) => s.from)), Math.max(...spans.map((s) => s.to))]
  return { timeline, locale: timeline.locale ?? 'en', categories, periods, events, yearly: timeline.yearly ?? [], domain }
}

export interface Filters {
  /** Free text, matched against title, description, tags, place and date label. */
  query: string
  /** Hidden category ids (`none` hides events without a category). */
  hidden: string[]
}

const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function matches(event: EventView, { query, hidden }: Filters): boolean {
  if (hidden.includes(event.category ?? 'none')) return false
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const haystack = normalize(
    [event.title, event.description, event.dateLabel, event.place?.name, event.categoryView?.label, ...(event.tags ?? [])]
      .filter(Boolean)
      .join(' '),
  )
  return words.every((word) => haystack.includes(word))
}

/** The filters stored in the URL: `?q=caporetto&hide=politics,command`. */
export function readFilters(params: URLSearchParams): Filters {
  return {
    query: params.get('q') ?? '',
    hidden: (params.get('hide') ?? '').split(',').filter(Boolean),
  }
}

export function writeFilters(params: URLSearchParams, { query, hidden }: Filters): URLSearchParams {
  const next = new URLSearchParams(params)
  if (query) next.set('q', query)
  else next.delete('q')
  if (hidden.length) next.set('hide', hidden.join(','))
  else next.delete('hide')
  return next
}

/** The date as the author wrote it: their label, else the point or range at its real precision. */
export function eventDate(event: Pick<EventView, 'dateLabel' | 'span'>, locale: string, style: 'long' | 'short' = 'long'): string {
  if (event.dateLabel) return event.dateLabel
  const { start, end, isRange } = event.span
  return isRange ? formatRange(start, end, locale, style) : formatPoint(start, locale, style)
}

/** "1915–1918": the years a span covers. */
export function yearSpan(start: { year: number }, end: { year: number }, locale: string): string {
  const a = formatPoint({ year: start.year, precision: 'year' }, locale)
  const b = formatPoint({ year: end.year, precision: 'year' }, locale)
  return a === b ? a : `${a}–${b}`
}
