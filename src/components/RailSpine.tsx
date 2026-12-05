import { ArrowLeft } from 'lucide-react'
import type { CSSProperties, PointerEvent, RefObject } from 'react'
import { Link } from 'react-router'
import { spineInk } from '../lib/color.ts'
import type { RailHandlers } from '../lib/timeline-context.ts'
import { fromValue } from '../model/time.ts'
import { yearSpan, type EventView, type TimelineView } from '../model/view.ts'
import SpineScale from './SpineScale.tsx'

interface Props {
  slug: string
  /** Its number on the shelf. */
  volume?: number
  view: TimelineView
  shown: EventView[]
  /** The part of the timeline on screen. */
  window?: [number, number]
  railRef: RefObject<RailHandlers | null>
}

const DEFAULT_CLOTH = '#2d4a7a'

/**
 * The timeline's spine, kept on screen: its title, its whole span to scale (the mini-map), the periods as
 * buttons and a bracket around what is on screen. Standing on the left on wide screens, a band on top on phones.
 */
export default function RailSpine({ slug, volume, view, shown, window, railRef }: Props) {
  const cloth = view.timeline.accent ?? DEFAULT_CLOTH
  const [start, end] = view.domain
  const position = (value: number) => `${(((value - start) / (end - start)) * 100).toFixed(3)}%`
  const marks = shown.map((e) => ({ from: e.span.from, to: e.span.to, importance: e.importance ?? 2 }))
  const periods = view.periods.map((p) => ({ from: p.span.from, to: p.span.to, row: p.row, alternate: p.alternate }))
  const years = yearSpan(fromValue(start, 'year'), fromValue(end - 1e-6, 'year'), view.locale)
  const style = { '--cloth': cloth, '--lettering': spineInk(cloth), viewTransitionName: `spine-${slug}` } as CSSProperties

  // A click on the scale jumps to that moment (the period buttons on top take their own clicks).
  const jump = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return
    const box = event.currentTarget.getBoundingClientRect()
    const vertical = box.height > box.width
    const ratio = vertical ? (event.clientY - box.top) / box.height : (event.clientX - box.left) / box.width
    railRef.current?.jump(start + ratio * (end - start))
  }

  return (
    <aside className="rail-spine" style={style} aria-label="Timeline overview">
      <Link to="/" viewTransition className="rail-home">
        <ArrowLeft aria-hidden="true" size={18} />
        <span>All timelines</span>
      </Link>
      {volume !== undefined && (
        <p className="rail-volume">
          <span className="visually-hidden">Volume </span>
          <span aria-hidden="true">No.</span> {volume}
        </p>
      )}
      <p className="rail-title" aria-hidden="true">
        {view.timeline.title}
      </p>
      <div className="rail-scale" onPointerUp={jump}>
        <SpineScale className="rail-scale-svg is-vertical" orientation="vertical" domain={view.domain} marks={marks} periods={periods} />
        <SpineScale className="rail-scale-svg is-horizontal" orientation="horizontal" domain={view.domain} marks={marks} periods={periods} />
        {view.periods.length > 0 && (
          <ol className="rail-periods" aria-label="Periods">
            {view.periods.map((period) => (
              <li
                key={period.id}
                style={
                  {
                    '--from': position(period.span.from),
                    '--to': position(period.span.to),
                    '--row': period.row,
                    '--rows': view.periodRows,
                  } as CSSProperties
                }
              >
                <button type="button" onClick={() => railRef.current?.period(period.id)} title={period.title}>
                  <span className="visually-hidden">Go to {period.title}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
        {window && (
          <span
            className="rail-window"
            aria-hidden="true"
            style={{ '--from': position(Math.max(window[0], start)), '--to': position(Math.min(window[1], end)) } as CSSProperties}
          />
        )}
      </div>
      <p className="rail-years">{years}</p>
    </aside>
  )
}
