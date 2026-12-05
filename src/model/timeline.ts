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

export function periodSpan(period: Period): Span {
  return eventSpan({ start: period.start, end: period.end })
}

/** Chronological order: start, then `order`, then longer spans first, then title. */
export function compareEvents(a: Event, b: Event): number {
  const sa = eventSpan(a)
  const sb = eventSpan(b)
  return sa.from - sb.from || (a.order ?? 0) - (b.order ?? 0) || sb.to - sa.to || a.title.localeCompare(b.title)
}

export const sortEvents = <T extends Event>(events: readonly T[]): T[] => [...events].sort(compareEvents)

/** The period an event belongs to: the explicit one, else the first period containing its start. */
export function periodOf(event: Event, periods: readonly Period[] = []): Period | undefined {
  if (event.period) return periods.find((period) => period.id === event.period)
  const { from } = eventSpan(event)
  return periods.find((period) => {
    const span = periodSpan(period)
    return from >= span.from && from < span.to
  })
}

/** From the earliest start to the latest end among events and periods. */
export function timelineSpan(timeline: Pick<Timeline, 'events' | 'periods'>): { start: Point; end: Point } {
  const spans = [...timeline.events.map(eventSpan), ...(timeline.periods ?? []).map(periodSpan)]
  const first = spans.reduce((a, b) => (b.from < a.from ? b : a))
  const last = spans.reduce((a, b) => (b.to > a.to ? b : a))
  return { start: first.start, end: last.end }
}
