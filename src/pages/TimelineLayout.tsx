import { ChartGantt, List } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, Outlet, useLoaderData, useLocation, useParams, useSearchParams } from 'react-router'
import FilterBar from '../components/FilterBar.tsx'
import Paragraphs from '../components/Paragraphs.tsx'
import RailSpine from '../components/RailSpine.tsx'
import ThemeToggle from '../components/ThemeToggle.tsx'
import { spineInk } from '../lib/color.ts'
import type { RailHandlers, TimelineContext } from '../lib/timeline-context.ts'
import { fromValue } from '../model/time.ts'
import type { Timeline } from '../model/timeline.gen.ts'
import { matches, readFilters, timelineView, writeFilters, yearSpan, type Filters } from '../model/view.ts'

/** Header, spine and filters shared by the story and the axis view of one timeline. */
export default function TimelineLayout() {
  const { timeline, volume } = useLoaderData() as { timeline: Timeline; volume?: number }
  const { slug = '' } = useParams()
  const { pathname } = useLocation()
  const [params, setParams] = useSearchParams()
  const view = useMemo(() => timelineView(timeline), [timeline])
  const filters = useMemo(() => readFilters(params, view.defaultHidden), [params, view.defaultHidden])
  const shown = useMemo(() => view.events.filter((event) => matches(event, filters)), [view, filters])
  const selectedId = params.get('event') ?? undefined
  // the static pages are served with a trailing slash (/street-fighter/, /street-fighter/axis/)
  const isAxis = /\/axis\/?$/.test(pathname)
  const [window, setWindow] = useState<[number, number]>()
  const railRef = useRef<RailHandlers | null>(null)

  useEffect(() => {
    document.title = `${timeline.title} · Timeline`
  }, [timeline.title])

  const setFilters = useCallback(
    (next: Filters) => setParams((current) => writeFilters(current, next, view.defaultHidden), { replace: true, preventScrollReset: true }),
    [setParams, view.defaultHidden],
  )
  const select = useCallback(
    (id: string | undefined) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (id) next.set('event', id)
          else next.delete('event')
          return next
        },
        { replace: true, preventScrollReset: true },
      ),
    [setParams],
  )
  const eventHref = useCallback((id: string) => `${import.meta.env.BASE_URL}${slug}${isAxis ? '/axis' : ''}?event=${id}`, [slug, isAxis])

  const context: TimelineContext = { slug, view, filters, setFilters, shown, selectedId, select, eventHref, setWindow, railRef }
  const search = params.toString() ? `?${params}` : ''
  const [start, end] = view.domain
  const years = yearSpan(fromValue(start, 'year'), fromValue(end - 1e-6, 'year'), view.locale)
  const accent = timeline.accent ? ({ '--accent': timeline.accent, '--accent-ink': spineInk(timeline.accent) } as CSSProperties) : undefined

  return (
    <div className="timeline-page" style={accent}>
      <RailSpine slug={slug} volume={volume} view={view} shown={shown} window={window} railRef={railRef} />
      <div className="timeline-main">
        <header className="timeline-header">
          <div className="timeline-heading">
            <h1 className="timeline-title">{timeline.title}</h1>
            <ThemeToggle />
          </div>
          {timeline.subtitle && <p className="timeline-subtitle">{timeline.subtitle}</p>}
          <dl className="timeline-facts">
            <div>
              <dt>Span</dt>
              <dd>{years}</dd>
            </div>
            <div>
              <dt>Events</dt>
              <dd>{view.events.length}</dd>
            </div>
            {view.periods.length > 0 && (
              <div>
                <dt>Periods</dt>
                <dd>{view.periods.length}</dd>
              </div>
            )}
            {view.yearly.length > 0 && (
              <div>
                <dt>Yearly dates</dt>
                <dd>{view.yearly.length}</dd>
              </div>
            )}
          </dl>
          <Paragraphs className="timeline-description" text={timeline.description} />
        </header>

        <div className="timeline-controls">
          <nav className="view-switch" aria-label="View">
            <Link to={{ pathname: `/${slug}`, search }} aria-current={isAxis ? undefined : 'page'} viewTransition>
              <List aria-hidden="true" size={18} />
              Story
            </Link>
            <Link to={{ pathname: `/${slug}/axis`, search }} aria-current={isAxis ? 'page' : undefined} viewTransition>
              <ChartGantt aria-hidden="true" size={18} />
              To scale
            </Link>
          </nav>
          <FilterBar view={view} filters={filters} onChange={setFilters} shownCount={shown.length} />
        </div>

        <Outlet context={context} />
      </div>
    </div>
  )
}
