// Axis ticks for a window of the time axis: picks the unit (centuries down to days) that fits the width.
import { formatPoint, fromValue, toValue, type Point } from './time.ts'

export interface Tick {
  value: number
  label: string
  /** A tick on a coarser boundary (a new year among months, a new decade among years…): drawn stronger. */
  major: boolean
}

type Unit = { kind: 'year'; step: number } | { kind: 'month'; step: number } | { kind: 'day'; step: number }

const units: Unit[] = [
  ...[1000, 500, 200, 100, 50, 20, 10, 5, 2, 1].map((step) => ({ kind: 'year' as const, step })),
  ...[6, 3, 1].map((step) => ({ kind: 'month' as const, step })),
  ...[14, 7, 2, 1].map((step) => ({ kind: 'day' as const, step })),
]

/** Approximate length of a unit step in years. */
const unitYears = (unit: Unit) => (unit.kind === 'year' ? unit.step : unit.kind === 'month' ? unit.step / 12 : unit.step / 365.25)

/** Ticks between `from` and `to` (axis values), about `minGap` px apart on a `width` px axis. */
export function ticks(from: number, to: number, width: number, locale = 'en', minGap = 96): Tick[] {
  const yearsPerPx = (to - from) / Math.max(width, 1)
  const unit = units.findLast((u) => unitYears(u) / yearsPerPx >= minGap) ?? units[0]
  const result: Tick[] = []
  const short = (point: Point) => formatPoint(point, locale, 'short')

  if (unit.kind === 'year') {
    // astronomical years are continuous, so a multiple of the step is a round year (…, -100, 0 = 1 BCE, 100, …)
    for (let astro = Math.ceil(from / unit.step) * unit.step; astro <= to; astro += unit.step) {
      const point = fromValue(astro, 'year')
      result.push({ value: astro, label: short(point), major: astro % (unit.step * 5) === 0 || unit.step >= 100 })
    }
    return result
  }

  if (unit.kind === 'month') {
    const start = fromValue(from, 'month')
    let { year, month } = start as Required<Pick<Point, 'year' | 'month'>>
    for (let guard = 0; guard < 2000; guard++) {
      const point: Point = { year, month, precision: 'month' }
      const value = toValue(point)
      if (value > to) break
      if (value >= from && (month - 1) % unit.step === 0) {
        result.push({ value, label: month === 1 ? String(short({ year, precision: 'year' })) : short(point), major: month === 1 })
      }
      month++
      if (month > 12) [month, year] = [1, year === -1 ? 1 : year + 1]
    }
    return result
  }

  let point = fromValue(from, 'day')
  for (let guard = 0; guard < 5000; guard++) {
    const value = toValue(point)
    if (value > to) break
    const { year, month, day } = point as Required<Point>
    // steps restart at each month, so ticks fall on the same days every month (1, 8, 15…)
    if (value >= from && (day - 1) % unit.step === 0 && day <= 28) {
      const label = day === 1 ? short({ year, month, precision: 'month' }) : formatPoint(point, locale, 'short').replace(/,?\s*-?\d+(\s*BC)?$/, '')
      result.push({ value, label, major: day === 1 })
    }
    point = fromValue(toValue(point, 'end') + 1e-9, 'day')
  }
  return result
}
