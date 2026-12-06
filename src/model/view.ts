// What the pages need from a timeline, computed once: spans, categories with colours, periods, the domain.
import { formatPoint, formatRange } from './time.ts'
import { eventSpan, periodBands, periodsOf, type PeriodBand, type Span } from './timeline.ts'
import type { Category, Event, Period, Subcategory, Timeline, YearlyEvent } from './timeline.gen.ts'

/** Marker colours for categories that don't set one (mid-tone, distinct, readable as fills on both grounds). */
const fallbackColors = ['#3b6fb6', '#c4372b', '#2f8a6a', '#d08a1e', '#6b4fa0', '#8a6a1f', '#1f7f8a', '#a3406f']

export interface CategoryView extends Category {
  color: string
}

/** A subcategory: what the reader sees and filters (a lane, a toggle, an entry's label). */
export interface SubcategoryView extends Subcategory {
  color: string
  category: CategoryView
  /** "Core team · JP releases", or just the label when it repeats the category's. */
  fullLabel: string
}

/** A period with its band: overlapping periods sit in different rows. */
export interface PeriodView extends Period, PeriodBand {}

export interface EventView extends Event {
  span: Span
  subcategoryView?: SubcategoryView
  /** Every category of the event: its subcategory's, then the listed ones. */
  categoryViews: CategoryView[]
  /** The periods the event falls in, at most one per row, in row order. */
  periodViews: PeriodView[]
}

export interface TimelineView {
  timeline: Timeline
  locale: string
  categories: CategoryView[]
  /** All subcategories, in the order of their categories. */
  subcategories: SubcategoryView[]
  /** Ids of the subcategories hidden until the reader turns them on. */
  defaultHidden: string[]
  periods: PeriodView[]
  /** How many rows the periods are stacked in (0 without periods). */
  periodRows: number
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
  const subcategories = categories.flatMap((category) =>
    (category.subcategories ?? []).map((subcategory) => ({
      ...subcategory,
      color: subcategory.color ?? category.color,
      category,
      fullLabel: subcategory.label === category.label ? subcategory.label : `${category.label} · ${subcategory.label}`,
    })),
  )
  const bands = periodBands(timeline.periods ?? [])
  const periods = (timeline.periods ?? []).map((period, index) => ({ ...period, ...bands[index] }))
  const rows = periods.map((p) => p.row)
  const periodRows = Math.max(0, ...rows.map((row) => row + 1))
  const events = timeline.events.map((event) => {
    const subcategoryView = subcategories.find((subcategory) => subcategory.id === event.subcategory)
    const categoryIds = new Set([subcategoryView?.category.id, ...(event.categories ?? [])])
    return {
      ...event,
      span: eventSpan(event),
      subcategoryView,
      categoryViews: categories.filter((category) => categoryIds.has(category.id)),
      periodViews: periodsOf(event, periods, rows),
    }
  })
  const spans = [...events.map((e) => e.span), ...periods.map((p) => p.span)]
  const domain: [number, number] = [Math.min(...spans.map((s) => s.from)), Math.max(...spans.map((s) => s.to))]
  const defaultHidden = subcategories.filter((s) => s.hidden).map((s) => s.id)
  return { timeline, locale: timeline.locale ?? 'en', categories, subcategories, defaultHidden, periods, periodRows, events, yearly: timeline.yearly ?? [], domain }
}

/** A category explained to the reader, with the subcategories they see of it. */
export interface CategoryNote {
  category: CategoryView
  /** Its subcategories that are lanes and filters, in order. */
  subcategories: SubcategoryView[]
}

/**
 * What the categories mean, for the "About the categories" panel. Readers only see subcategories, so a category
 * is listed when one of its subcategories is in `lanes` (those with events) and it or one of them has a description.
 */
export function categoryNotes(view: TimelineView, lanes: ReadonlySet<string>): CategoryNote[] {
  return view.categories
    .map((category) => ({
      category,
      subcategories: view.subcategories.filter((s) => s.category.id === category.id && lanes.has(s.id)),
    }))
    .filter(({ category, subcategories }) => subcategories.length && (category.description || subcategories.some((s) => s.description)))
}

export interface Filters {
  /** Free text, matched against title, description, tags, place, date label and categories. */
  query: string
  /** Hidden subcategory ids (`none` hides events without a subcategory). */
  hidden: string[]
}

/** The lane and filter an event belongs to. */
export const laneOf = (event: Pick<Event, 'subcategory'>) => event.subcategory ?? 'none'

const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function matches(event: EventView, { query, hidden }: Filters): boolean {
  if (hidden.includes(laneOf(event))) return false
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const haystack = normalize(
    [
      event.title,
      event.description,
      event.dateLabel,
      event.place?.name,
      event.subcategoryView?.label,
      ...event.categoryViews.map((c) => c.label),
      ...(event.tags ?? []),
    ]
      .filter(Boolean)
      .join(' '),
  )
  return words.every((word) => haystack.includes(word))
}

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id) => b.includes(id))

/** True when the hidden subcategories are the timeline's default ones. */
export const isDefaultHidden = (hidden: readonly string[], defaultHidden: readonly string[]) => sameSet(hidden, defaultHidden)

/**
 * The filters stored in the URL: `?q=caporetto&hide=politics,command`. Without `hide`, the subcategories marked
 * `hidden` in the file are hidden; `hide=` (empty) shows them all.
 */
export function readFilters(params: URLSearchParams, defaultHidden: readonly string[] = []): Filters {
  const hide = params.get('hide')
  return {
    query: params.get('q') ?? '',
    hidden: hide === null ? [...defaultHidden] : hide.split(',').filter(Boolean),
  }
}

export function writeFilters(params: URLSearchParams, { query, hidden }: Filters, defaultHidden: readonly string[] = []): URLSearchParams {
  const next = new URLSearchParams(params)
  if (query) next.set('q', query)
  else next.delete('q')
  if (isDefaultHidden(hidden, defaultHidden)) next.delete('hide')
  else next.set('hide', hidden.join(','))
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
