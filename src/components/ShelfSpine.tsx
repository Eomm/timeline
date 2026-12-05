import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { spineInk } from '../lib/color.ts'
import type { TimelineSummary } from '../model/summary.ts'
import { formatPoint, toValue } from '../model/time.ts'
import SpineScale from './SpineScale.tsx'

const DEFAULT_CLOTH = '#2d4a7a'

/** One timeline on the shelf: a spine in its own colour, standing (wide screens) or lying flat (phones). */
export default function ShelfSpine({ summary }: { summary: TimelineSummary }) {
  const cloth = summary.accent ?? DEFAULT_CLOTH
  const startYear = formatPoint({ year: summary.start.year, precision: 'year' }, summary.locale)
  const endYear = formatPoint({ year: summary.end.year, precision: 'year' }, summary.locale)
  const span = startYear === endYear ? startYear : `${startYear}–${endYear}`
  const style = {
    '--cloth': cloth,
    '--lettering': spineInk(cloth),
    // thicker volumes for longer timelines
    '--thickness': `${Math.round(Math.min(132, 64 + summary.eventCount * 2.4))}px`,
    viewTransitionName: `spine-${summary.slug}`,
  } as CSSProperties
  const domain: [number, number] = [toValue(summary.start, 'start'), toValue(summary.end, 'end')]
  return (
    <Link to={`/${summary.slug}`} viewTransition className="shelf-spine" style={style} aria-label={`No. ${summary.volume}, ${summary.title}, ${span}`}>
      <span className="shelf-spine-volume" aria-hidden="true">
        No. {summary.volume}
      </span>
      <span className="shelf-spine-title">{summary.title}</span>
      <span className="shelf-spine-years">
        <span>{startYear}</span>
        {endYear !== startYear && <span>{endYear}</span>}
      </span>
      <SpineScale className="shelf-spine-scale is-vertical" orientation="vertical" domain={domain} marks={summary.marks} periods={summary.periods} />
      <SpineScale className="shelf-spine-scale is-horizontal" orientation="horizontal" domain={domain} marks={summary.marks} periods={summary.periods} />
    </Link>
  )
}
