// Domain helpers on a (validated) timeline: event spans, sorting, periods, overall span.
import { parsePoint, toValue, type Point } from './time.ts'
import type { Event, Period, Timeline } from './timeline.gen.ts'

/** Where an event sits in time: its first and last point and their axis values ([start, end) in years). */
export interface Span {
  start: Point
  end: Point
  /** Axis value where the event begins. */
  from: number
  /** Axis value where the event ends (exclusive). */
  to: number
  /** True when the event has `start` + `end` rather than a single `date`. */
  isRange: boolean
}

export function eventSpan(event: Pick<Event, 'date' | 'start' | 'end'>): Span {
  const start = parsePoint(event.date ?? event.start!)
  const end = event.date ? start : parsePoint(event.end!)
  return { start, end, from: toValue(start, 'start'), to: toValue(end, 'end'), isRange: !event.date }
}

export function periodSpan(period: Pick<Period, 'start' | 'end'>): Span {
  return eventSpan({ start: period.start, end: period.end })
}

/** Chronological order: start, then `order`, then longer spans first, then title. */
export function compareEvents(a: Event, b: Event): number {
  const sa = eventSpan(a)
  const sb = eventSpan(b)
  return sa.from - sb.from || (a.order ?? 0) - (b.order ?? 0) || sb.to - sa.to || a.title.localeCompare(b.title)
}

export const sortEvents = <T extends Event>(events: readonly T[]): T[] => [...events].sort(compareEvents)

/**
 * Periods may overlap (console generations and publishers, campaigns and seasons): they are stacked in rows.
 * In the order of the file, each period takes the first row where it overlaps no other: list the main periods first.
 * Returns the row of each period.
 */
export function stackPeriods(periods: readonly Pick<Period, 'start' | 'end'>[]): number[] {
  const rows: Span[][] = []
  return periods.map((period) => {
    const span = periodSpan(period)
    let row = rows.findIndex((taken) => taken.every((other) => span.to <= other.from || span.from >= other.to))
    if (row === -1) row = rows.push([]) - 1
    rows[row].push(span)
    return row
  })
}

export interface PeriodBand {
  span: Span
  /** Row of the stack (0 = the main periods). */
  row: number
  /** Every other band of a row, in time order, is drawn in the lighter tone. */
  alternate: boolean
}

/** Where each period is drawn: its span, its row, its tone. */
export function periodBands(periods: readonly Pick<Period, 'start' | 'end'>[]): PeriodBand[] {
  const rows = stackPeriods(periods)
  const spans = periods.map(periodSpan)
  return spans.map((span, index) => ({
    span,
    row: rows[index],
    alternate: spans.filter((other, i) => rows[i] === rows[index] && other.from < span.from).length % 2 === 1,
  }))
}

const contains = (period: Pick<Period, 'start' | 'end'>, value: number) => {
  const span = periodSpan(period)
  return value >= span.from && value < span.to
}

/**
 * The periods an event belongs to, at most one per row, in row order: in each row the explicit `period` if it is
 * there, else the period containing the event's start.
 */
export function periodsOf<P extends Period>(event: Event, periods: readonly P[] = [], rows = stackPeriods(periods)): P[] {
  const { from } = eventSpan(event)
  const explicit = event.period ? periods.findIndex((period) => period.id === event.period) : -1
  const result: P[] = []
  for (let row = 0; row <= Math.max(-1, ...rows); row++) {
    const index = explicit !== -1 && rows[explicit] === row ? explicit : periods.findIndex((period, i) => rows[i] === row && contains(period, from))
    if (index !== -1) result.push(periods[index])
  }
  return result
}

/** From the earliest start to the latest end among events and periods. */
export function timelineSpan(timeline: Pick<Timeline, 'events' | 'periods'>): { start: Point; end: Point } {
  const spans = [...timeline.events.map(eventSpan), ...(timeline.periods ?? []).map(periodSpan)]
  const first = spans.reduce((a, b) => (b.from < a.from ? b : a))
  const last = spans.reduce((a, b) => (b.to > a.to ? b : a))
  return { start: first.start, end: last.end }
}
