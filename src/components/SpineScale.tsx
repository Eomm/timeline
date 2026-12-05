// The ticks stamped along a spine: periods as alternating bands (overlapping ones side by side, one strip per
// row of the stack), events at their real position in time.
// Purely visual (aria-hidden): the same information is in the page as text.

export interface ScaleMark {
  from: number
  to: number
  importance: number
}

export interface ScaleBand {
  from: number
  to: number
  /** Row of the stack: each row takes an equal strip across the spine. */
  row: number
  alternate: boolean
}

interface Props {
  domain: [number, number]
  marks: ScaleMark[]
  periods: ScaleBand[]
  orientation: 'vertical' | 'horizontal'
  className?: string
}

const LENGTH = 1000
const reach = { 1: 38, 2: 64, 3: 100 } as Record<number, number>

export default function SpineScale({ domain: [start, end], marks, periods, orientation, className }: Props) {
  const position = (value: number) => ((value - start) / (end - start || 1)) * LENGTH
  const vertical = orientation === 'vertical'
  const rows = Math.max(1, ...periods.map((band) => band.row + 1))
  // along = position on the time axis, across = 0..100 across the spine
  const rect = (along: number, size: number, across: number, depth: number) =>
    vertical ? { x: across, y: along, width: depth, height: size } : { x: along, y: across, width: size, height: depth }
  return (
    <svg
      className={className}
      viewBox={vertical ? `0 0 100 ${LENGTH}` : `0 0 ${LENGTH} 100`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {periods.map((band, index) => (
        <rect
          key={`p${index}`}
          className="scale-band"
          data-alternate={band.alternate || undefined}
          {...rect(position(band.from), position(band.to) - position(band.from), (band.row * 100) / rows, 100 / rows)}
        />
      ))}
      {marks.map((mark, index) => {
        const depth = reach[mark.importance] ?? reach[2]
        const from = position(mark.from)
        const size = position(mark.to) - from
        // a span longer than ~0.6% of the spine reads as a bar; anything shorter is a hairline tick
        if (size > 6) return <rect key={index} className="scale-span" {...rect(from, size, 100 - depth, depth)} />
        const at = from + size / 2
        return vertical ? (
          <line key={index} className="scale-tick" x1={100 - depth} x2={100} y1={at} y2={at} vectorEffect="non-scaling-stroke" />
        ) : (
          <line key={index} className="scale-tick" y1={100 - depth} y2={100} x1={at} x2={at} vectorEffect="non-scaling-stroke" />
        )
      })}
    </svg>
  )
}
