// The index entry of a timeline (data/index.json): enough to list it and draw its miniature.
import type { Point } from './time.ts'
import { eventSpan, periodBands, sortEvents, timelineSpan } from './timeline.ts'
import type { Image, Timeline } from './timeline.gen.ts'

export interface TimelineSummary {
  slug: string
  /** Position on the shelf (1, 2, …): the shelf is in chronological order of start. */
  volume: number
  title: string
  subtitle?: string
  tags: string[]
  accent?: string
  locale?: string
  cover?: Image
  start: Point
  end: Point
  eventCount: number
  yearlyCount: number
  /** Axis values, stack row and tone of the periods, for the miniature. */
  periods: { title: string; from: number; to: number; row: number; alternate: boolean }[]
  /** Axis values and importance of the events, for the miniature. */
  marks: { from: number; to: number; importance: number }[]
}

export function summarize(slug: string, timeline: Timeline): Omit<TimelineSummary, 'volume'> {
  const { start, end } = timelineSpan(timeline)
  return {
    slug,
    title: timeline.title,
    subtitle: timeline.subtitle,
    tags: timeline.tags ?? [],
    accent: timeline.accent,
    locale: timeline.locale,
    cover: timeline.cover,
    start,
    end,
    eventCount: timeline.events.length,
    yearlyCount: timeline.yearly?.length ?? 0,
    periods: periodBands(timeline.periods ?? []).map(({ span, row, alternate }, index) => ({
      title: timeline.periods![index].title,
      from: span.from,
      to: span.to,
      row,
      alternate,
    })),
    marks: sortEvents(timeline.events).map((event) => {
      const span = eventSpan(event)
      return { from: span.from, to: span.to, importance: event.importance ?? 2 }
    }),
  }
}
