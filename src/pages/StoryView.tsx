import { useEffect, useLayoutEffect, useRef } from 'react'
import EventEntry from '../components/EventEntry.tsx'
import Paragraphs from '../components/Paragraphs.tsx'
import YearlyCalendar from '../components/YearlyCalendar.tsx'
import { useTimeline } from '../lib/timeline-context.ts'
import { formatRange } from '../model/time.ts'
import type { EventView, PeriodView } from '../model/view.ts'

interface Section {
  key: string
  period?: PeriodView
  events: EventView[]
}

/** Consecutive events of the same period form a section, opened by the period's title. */
function sections(events: EventView[]): Section[] {
  const result: Section[] = []
  for (const event of events) {
    const last = result.at(-1)
    if (last && last.period?.id === event.periodView?.id) last.events.push(event)
    else result.push({ key: `${event.periodView?.id ?? 'none'}-${event.id}`, period: event.periodView, events: [event] })
  }
  return result
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function reveal(element: Element | null, focus = false) {
  if (!element) return
  element.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' })
  if (focus) element.querySelector<HTMLElement>('.entry-title')?.focus({ preventScroll: true })
}

/** The timeline read in order, like the track listing of a box set's booklet. */
export default function StoryView() {
  const { view, shown, filters, setFilters, selectedId, eventHref, setWindow, railRef } = useTimeline()
  const list = useRef<HTMLDivElement>(null)

  // Spine → story: jump to the nearest event, or to a period's opener.
  useLayoutEffect(() => {
    railRef.current = {
      jump(value) {
        const nearest = shown.reduce<EventView | undefined>(
          (best, event) => (!best || Math.abs(event.span.from - value) < Math.abs(best.span.from - value) ? event : best),
          undefined,
        )
        if (nearest) reveal(document.getElementById(`event-${nearest.id}`), true)
      },
      period(id) {
        const opener = document.getElementById(`period-${id}`)
        if (opener) reveal(opener)
        else {
          // the period's events are filtered out: go to the nearest moment instead
          const period = view.periods.find((p) => p.id === id)
          if (period) this.jump(period.span.from)
        }
      },
    }
    return () => {
      railRef.current = null
    }
  }, [railRef, shown, view.periods])

  // A shared link opens on its event.
  useEffect(() => {
    if (selectedId) reveal(document.getElementById(`event-${selectedId}`))
    // only on arrival: later selections come from the reader, who is already there
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The spine's bracket follows the entries on screen.
  useEffect(() => {
    const entries = list.current?.querySelectorAll<HTMLElement>('.entry')
    if (!entries?.length) return setWindow(undefined)
    const byId = new Map(shown.map((e) => [`event-${e.id}`, e]))
    const onScreen = new Set<string>()
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          if (record.isIntersecting) onScreen.add(record.target.id)
          else onScreen.delete(record.target.id)
        }
        const spans = [...onScreen].map((id) => byId.get(id)?.span).filter((s) => s !== undefined)
        setWindow(spans.length ? [Math.min(...spans.map((s) => s.from)), Math.max(...spans.map((s) => s.to))] : undefined)
      },
      { rootMargin: '-15% 0px -15% 0px' },
    )
    entries.forEach((entry) => observer.observe(entry))
    return () => {
      observer.disconnect()
      setWindow(undefined)
    }
  }, [shown, setWindow])

  const groups = sections(shown)
  return (
    <div className="story" ref={list}>
      {shown.length === 0 ? (
        <div className="empty">
          <p>No events match these filters.</p>
          <button type="button" className="text-button" onClick={() => setFilters({ query: '', hidden: [] })}>
            Show every event
          </button>
        </div>
      ) : (
        groups.map(({ key, period, events }, index) => (
          <section key={key} className="story-section" aria-labelledby={period ? `period-${period.id}` : undefined}>
            {period && groups.findIndex((g) => g.period?.id === period.id) === index && (
              <header className="opener">
                <h2 id={`period-${period.id}`} className="opener-title" tabIndex={-1}>
                  {period.title}
                </h2>
                <p className="opener-range">{formatRange(period.span.start, period.span.end, view.locale)}</p>
                <Paragraphs className="opener-text" text={period.description} />
              </header>
            )}
            <ol className="track-list">
              {events.map((event) => (
                <li key={event.id}>
                  <EventEntry event={event} locale={view.locale} href={eventHref(event.id)} selected={event.id === selectedId} />
                </li>
              ))}
            </ol>
          </section>
        ))
      )}
      {!filters.query && <YearlyCalendar yearly={view.yearly} categories={view.categories} locale={view.locale} />}
    </div>
  )
}
