import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import EventEntry from '../components/EventEntry.tsx'
import PeriodHeader from '../components/PeriodHeader.tsx'
import { spineInk } from '../lib/color.ts'
import { useTimeline } from '../lib/timeline-context.ts'
import { ticks } from '../model/ticks.ts'
import { formatRange } from '../model/time.ts'
import { eventDate, laneOf, type EventView, type PeriodView } from '../model/view.ts'

type Window = [number, number]

const MIN_SPAN = 7 / 365.25 // a week
const ROW = 48
const LANE_HEAD = 30
const MARKER = 14

// Label widths, measured with the label's real font so rows don't collide.
let canvas: CanvasRenderingContext2D | null = null
function textWidth(text: string, importance: number): number {
  canvas ??= document.createElement('canvas').getContext('2d')
  if (!canvas) return text.length * 8
  const size = importance === 3 ? 16 : importance === 1 ? 13.5 : 15
  canvas.font = `${importance === 3 ? 650 : 500} ${size}px "Literata Variable", Georgia, serif`
  return canvas.measureText(text).width
}

function useWidth(ref: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return width
}

interface Placed {
  event: EventView
  /** left edge of the bar/marker and of the whole item, in px */
  x: number
  barWidth: number
  width: number
  row: number
  labelOffset: number
}

/** Greedy row packing per lane: an item takes the first row whose last item ends before it starts. */
function placeLane(events: EventView[], scale: (v: number) => number, width: number): { items: Placed[]; rows: number } {
  const rowEnds: number[] = []
  const items: Placed[] = []
  for (const event of events) {
    const x0 = scale(event.span.from)
    const x1 = scale(event.span.to)
    if (x1 < -40 || x0 > width + 40) continue
    const isBar = event.span.isRange || x1 - x0 > MARKER
    const barWidth = isBar ? Math.max(x1 - x0, 4) : MARKER
    // a bar that starts off-screen keeps its label in view
    const labelStart = Math.max(x0, 4)
    const labelWidth = textWidth(event.title, event.importance ?? 2) + 10
    const right = Math.max(x0 + barWidth, labelStart + labelWidth)
    let row = rowEnds.findIndex((end) => end + 10 <= x0)
    if (row === -1) row = rowEnds.push(right) - 1
    else rowEnds[row] = right
    items.push({ event, x: x0, barWidth, width: right - x0, row, labelOffset: labelStart - x0 })
  }
  return { items, rows: Math.max(rowEnds.length, 1) }
}

/** The timeline drawn to scale: lanes per subcategory, period bands, zoom and pan. An event or a period chosen on the chart is told below it. */
export default function AxisView() {
  const { view, shown, selectedId, select, eventHref, setWindow, railRef } = useTimeline()
  const plot = useRef<HTMLDivElement>(null)
  const width = useWidth(plot)
  const widthRef = useRef(width)
  useLayoutEffect(() => {
    widthRef.current = width
  }, [width])

  const full = useMemo<Window>(() => {
    const [a, b] = view.domain
    const pad = Math.max((b - a) * 0.03, 0.05)
    return [a - pad, b + pad]
  }, [view.domain])
  const maxSpan = (full[1] - full[0]) * 1.5

  const clamp = useCallback(
    ([a, b]: Window): Window => {
      let span = Math.min(Math.max(b - a, MIN_SPAN), maxSpan)
      const center = (a + b) / 2
      span = Number.isFinite(span) ? span : maxSpan
      // keep part of the timeline on screen
      const c = Math.min(Math.max(center, full[0]), full[1])
      return [c - span / 2, c + span / 2]
    },
    [full, maxSpan],
  )

  const [win, setWin] = useState<Window>(() => {
    const selected = view.events.find((e) => e.id === selectedId)
    if (!selected) return full
    const span = Math.min(Math.max((selected.span.to - selected.span.from) * 8, (full[1] - full[0]) / 6), full[1] - full[0])
    const center = (selected.span.from + selected.span.to) / 2
    return [center - span / 2, center + span / 2]
  })

  const zoom = useCallback(
    (factor: number, anchor = 0.5) =>
      setWin(([a, b]) => {
        const at = a + (b - a) * anchor
        const span = (b - a) * factor
        return clamp([at - span * anchor, at + span * (1 - anchor)])
      }),
    [clamp],
  )
  const pan = useCallback(
    (px: number) =>
      setWin(([a, b]) => {
        const shift = (-px / Math.max(widthRef.current, 1)) * (b - a)
        return clamp([a + shift, b + shift])
      }),
    [clamp],
  )

  const fit = useCallback(
    (period: PeriodView) => {
      const pad = (period.span.to - period.span.from) * 0.08
      setWin(clamp([period.span.from - pad, period.span.to + pad]))
    },
    [clamp],
  )

  // The detail below the chart tells the chosen period, else the selected event (in the URL): one at a time.
  const [periodId, setPeriodId] = useState<string>()
  const choosePeriod = useCallback(
    (id: string | undefined) => {
      setPeriodId(id)
      if (id) select(undefined)
    },
    [select],
  )
  const chooseEvent = (id: string | undefined) => {
    setPeriodId(undefined)
    select(id)
  }

  // The spine shows the window and moves it; its period buttons fit the period and tell it.
  useEffect(() => setWindow(win), [win, setWindow])
  useEffect(() => () => setWindow(undefined), [setWindow])
  useLayoutEffect(() => {
    railRef.current = {
      jump: (value) => setWin(([a, b]) => clamp([value - (b - a) / 2, value + (b - a) / 2])),
      period: (id) => {
        const period = view.periods.find((p) => p.id === id)
        if (!period) return
        fit(period)
        choosePeriod(id)
      },
    }
    return () => {
      railRef.current = null
    }
  }, [railRef, clamp, fit, choosePeriod, view.periods])

  // Labels are measured with the web font: measure again once it has loaded.
  const [, setFontsReady] = useState(false)
  useEffect(() => {
    document.fonts?.ready.then(() => setFontsReady(true))
  }, [])

  // Wheel: Ctrl/⌘ + wheel (and trackpad pinch) zooms, horizontal or Shift + wheel pans; plain vertical scroll stays the page's.
  useEffect(() => {
    const element = plot.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      const box = element.getBoundingClientRect()
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault()
        zoom(Math.exp(event.deltaY * 0.01), (event.clientX - box.left) / box.width)
      } else if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        event.preventDefault()
        pan(-(event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX))
      }
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [zoom, pan])

  // Pointers: one drags, two pinch. A drag of more than a few px is not a click.
  const pointers = useRef(new Map<number, number>())
  const dragged = useRef(false)
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.set(event.pointerId, event.clientX)
    dragged.current = false
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const map = pointers.current
    const previous = map.get(event.pointerId)
    if (previous === undefined) return
    const box = event.currentTarget.getBoundingClientRect()
    if (map.size === 1) {
      const dx = event.clientX - previous
      if (!dragged.current && Math.abs(dx) < 4) return
      if (!dragged.current) event.currentTarget.setPointerCapture(event.pointerId)
      dragged.current = true
      map.set(event.pointerId, event.clientX)
      pan(dx)
    } else if (map.size === 2) {
      const [other] = [...map].filter(([id]) => id !== event.pointerId).map(([, x]) => x)
      const before = Math.abs(previous - other)
      const after = Math.abs(event.clientX - other)
      map.set(event.pointerId, event.clientX)
      dragged.current = true
      if (before > 10 && after > 10) zoom(before / after, ((event.clientX + other) / 2 - box.left) / box.width)
    }
  }
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = widthRef.current * 0.15
    const actions: Record<string, () => void> = {
      ArrowLeft: () => pan(step),
      ArrowRight: () => pan(-step),
      '+': () => zoom(0.7),
      '=': () => zoom(0.7),
      '-': () => zoom(1 / 0.7),
      '0': () => setWin(full),
    }
    const action = actions[event.key]
    if (action && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault()
      action()
    }
  }

  const [a, b] = win
  const scale = (value: number) => ((value - a) / (b - a)) * width
  const tickList = width ? ticks(a, b, width, view.locale) : []
  const lanes = [
    ...view.subcategories.map((s) => ({ id: s.id, label: s.fullLabel, color: s.color })),
    { id: 'none', label: 'Other', color: 'var(--ink-soft)' },
  ]
    .map((lane) => ({ ...lane, events: shown.filter((e) => laneOf(e) === lane.id) }))
    .filter((lane) => lane.events.length)
    .map((lane) => ({ ...lane, ...placeLane(lane.events, scale, width) }))
  const selected = shown.find((e) => e.id === selectedId)
  const chosenPeriod = view.periods.find((p) => p.id === periodId)
  const showAll = a <= full[0] + 1e-9 && b >= full[1] - 1e-9

  return (
    <div className="axis">
      <div className="axis-toolbar">
        <div className="axis-zoom" role="group" aria-label="Zoom">
          <button type="button" className="icon-button" onClick={() => zoom(0.6)} disabled={b - a <= MIN_SPAN * 1.01}>
            <ZoomIn aria-hidden="true" size={18} />
            <span className="visually-hidden">Zoom in</span>
          </button>
          <button type="button" className="icon-button" onClick={() => zoom(1 / 0.6)} disabled={b - a >= maxSpan * 0.99}>
            <ZoomOut aria-hidden="true" size={18} />
            <span className="visually-hidden">Zoom out</span>
          </button>
          <button type="button" className="quiet-button" onClick={() => setWin(full)} disabled={showAll}>
            <Maximize2 aria-hidden="true" size={16} />
            Show everything
          </button>
        </div>
        <p id="axis-hint" className="axis-hint">
          Drag to move through time. Pinch, or hold Ctrl and scroll, to zoom. With the keyboard: arrows, + and −.
        </p>
      </div>

      <div
        ref={plot}
        className="axis-plot"
        tabIndex={0}
        role="group"
        aria-label={`${view.timeline.title}, drawn to scale`}
        aria-describedby="axis-hint"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        onClickCapture={(event) => {
          // the click that ends a drag must not select the event under the pointer
          if (dragged.current) {
            event.stopPropagation()
            dragged.current = false
          }
        }}
      >
        <div className="axis-grid" aria-hidden="true">
          {tickList.map((tick) => (
            <span key={tick.value} className="axis-gridline" data-major={tick.major || undefined} style={{ left: scale(tick.value) }} />
          ))}
        </div>
        <div className="axis-ticks" aria-hidden="true">
          {tickList.map((tick) => (
            <span key={tick.value} className="axis-tick" data-major={tick.major || undefined} style={{ left: scale(tick.value) }}>
              {tick.label}
            </span>
          ))}
        </div>
        {view.periods.length > 0 && (
          <ol className="axis-periods" aria-label="Periods" style={{ '--rows': view.periodRows } as CSSProperties}>
            {view.periods.map((period) => {
              const x0 = Math.max(scale(period.span.from), 0)
              const x1 = Math.min(scale(period.span.to), width)
              if (x1 <= 0 || x0 >= width) return null
              return (
                <li
                  key={period.id}
                  className="axis-period"
                  data-alternate={period.alternate || undefined}
                  style={{ left: x0, width: x1 - x0, '--row': period.row, ...(period.color ? { '--band': period.color, '--band-ink': spineInk(period.color) } : {}) } as CSSProperties}
                >
                  <button type="button" aria-pressed={period.id === periodId} onClick={() => choosePeriod(period.id === periodId ? undefined : period.id)}>
                    <span className="axis-period-title">{period.title}</span>
                    <span className="visually-hidden">, {formatRange(period.span.start, period.span.end, view.locale)}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        )}
        <div className="axis-lanes">
          {lanes.map((lane) => (
            <section key={lane.id} className="axis-lane" style={{ '--category': lane.color, height: LANE_HEAD + lane.rows * ROW } as CSSProperties} aria-label={lane.label}>
              <h2 className="axis-lane-title">
                <span className="swatch" aria-hidden="true" />
                {lane.label}
              </h2>
              {lane.items.map(({ event, x, barWidth, width: itemWidth, row, labelOffset }) => (
                <button
                  key={event.id}
                  type="button"
                  className="axis-item"
                  data-importance={event.importance ?? 2}
                  data-range={event.span.isRange || barWidth > MARKER || undefined}
                  aria-pressed={event.id === selectedId}
                  style={{ left: x, top: LANE_HEAD + row * ROW, width: itemWidth, '--bar': `${barWidth}px`, '--label': `${labelOffset}px` } as CSSProperties}
                  onClick={() => chooseEvent(event.id === selectedId ? undefined : event.id)}
                >
                  <span className="axis-mark" aria-hidden="true" />
                  <span className="axis-label">
                    {event.title}
                    <span className="visually-hidden">, {eventDate(event, view.locale)}</span>
                  </span>
                </button>
              ))}
            </section>
          ))}
        </div>
      </div>

      <section className="axis-detail" aria-live="polite" aria-label="Selected event or period">
        {chosenPeriod ? (
          <div className="axis-detail-period">
            <PeriodHeader period={chosenPeriod} locale={view.locale} />
            <button type="button" className="quiet-button" onClick={() => fit(chosenPeriod)}>
              <Maximize2 aria-hidden="true" size={16} />
              Fit the period on screen
            </button>
          </div>
        ) : selected ? (
          <EventEntry event={selected} locale={view.locale} href={eventHref(selected.id)} selected headingLevel={2} />
        ) : (
          <p className="axis-detail-empty">
            {shown.length ? 'Choose an event or a period on the chart to read its story here.' : 'No events match these filters.'}
          </p>
        )}
      </section>
    </div>
  )
}
