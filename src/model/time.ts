// Dates of a timeline: partial (year, year-month, full date), possibly BCE, never through JS `Date` arithmetic
// (which can't represent "May 1915" as a span, and needs care before year 100). Pure functions, unit-tested.

export type Precision = 'year' | 'month' | 'day'

/** A parsed TimePoint ("1915", "1915-05", "1915-05-24", "-490-09-12"). Year 1 BCE is -1: there is no year 0. */
export interface Point {
  year: number
  month?: number
  day?: number
  precision: Precision
}

const pointPattern = /^(-?\d{1,6})(?:-(\d{2})(?:-(\d{2}))?)?$/
const monthDayPattern = /^--(\d{2})-(\d{2})$/

/** Parses a TimePoint; throws on a malformed one (the schema and the checks reject them before). */
export function parsePoint(value: string): Point {
  const match = pointPattern.exec(value)
  if (!match) throw new Error(`invalid date "${value}"`)
  const year = Number(match[1])
  if (match[3]) return { year, month: Number(match[2]), day: Number(match[3]), precision: 'day' }
  if (match[2]) return { year, month: Number(match[2]), precision: 'month' }
  return { year, precision: 'year' }
}

/** Astronomical year numbering (1 BCE = 0, 2 BCE = -1): continuous, so it can be used for arithmetic. */
const astronomical = (year: number) => (year < 0 ? year + 1 : year)

export function isLeapYear(year: number): boolean {
  const y = astronomical(year)
  return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

/** Why a TimePoint is not a real date (year 0, 30 February…), or undefined when it is fine. */
export function pointProblem(value: string): string | undefined {
  if (!pointPattern.test(value)) return `"${value}" is not a date (use YYYY, YYYY-MM or YYYY-MM-DD)`
  const { year, month, day } = parsePoint(value)
  if (year === 0) return 'there is no year 0: 1 BCE is -1, 1 CE is 1'
  if (month && day && day > daysInMonth(year, month)) return `"${value}" does not exist (the month has ${daysInMonth(year, month)} days)`
  return undefined
}

/** Why a MonthDay ("--02-29") is not a real day of the year, or undefined when it is fine. */
export function monthDayProblem(value: string): string | undefined {
  const match = monthDayPattern.exec(value)
  if (!match) return `"${value}" is not a day of the year (use --MM-DD)`
  const [month, day] = [Number(match[1]), Number(match[2])]
  // 2000 is a leap year: 29 February is a valid yearly date
  if (day > daysInMonth(2000, month)) return `"${value}" does not exist`
  return undefined
}

function dayOfYear(year: number, month: number, day: number): number {
  let days = day - 1
  for (let m = 1; m < month; m++) days += daysInMonth(year, m)
  return days
}

const daysInYear = (year: number) => (isLeapYear(year) ? 366 : 365)

/**
 * The position of a point on a continuous axis, in (astronomical) years. A point covers its whole precision:
 * `edge: 'start'` is where it begins, `edge: 'end'` where it ends ("1918" ends where 1919 begins).
 */
export function toValue(point: Point, edge: 'start' | 'end' = 'start'): number {
  const { year, month, day, precision } = point
  const base = astronomical(year)
  if (precision === 'year') return edge === 'start' ? base : base + 1
  const length = daysInYear(year)
  if (precision === 'month') {
    const startDay = dayOfYear(year, month!, 1)
    const offset = edge === 'start' ? startDay : startDay + daysInMonth(year, month!)
    return base + offset / length
  }
  const offset = dayOfYear(year, month!, day!) + (edge === 'start' ? 0 : 1)
  return base + offset / length
}

/** The point a value falls in, at the given precision (inverse of toValue with edge 'start'). */
export function fromValue(value: number, precision: Precision): Point {
  const astro = Math.floor(value)
  const year = astro <= 0 ? astro - 1 : astro
  if (precision === 'year') return { year, precision }
  // the epsilon absorbs floating point error (toValue of 24 May must not read back as 23 May)
  let days = Math.floor((value - astro) * daysInYear(year) + 1e-6)
  let month = 1
  while (month < 12 && days >= daysInMonth(year, month)) days -= daysInMonth(year, month++)
  if (precision === 'month') return { year, month, precision }
  return { year, month, day: Math.min(days + 1, daysInMonth(year, month)), precision }
}

/** A UTC Date for formatting only. setUTCFullYear keeps years 0–99 (Date.UTC would map them to 1900–1999). */
function toDate(point: Point): Date {
  const date = new Date(Date.UTC(2000, (point.month ?? 1) - 1, point.day ?? 1))
  date.setUTCFullYear(astronomical(point.year))
  return date
}

export type DateStyle = 'long' | 'short'

function formatOptions(precision: Precision, style: DateStyle, bce: boolean): Intl.DateTimeFormatOptions {
  const options: Intl.DateTimeFormatOptions = { timeZone: 'UTC', year: 'numeric' }
  if (bce) options.era = 'short'
  if (precision !== 'year') options.month = style === 'long' ? 'long' : 'short'
  if (precision === 'day') options.day = 'numeric'
  return options
}

const formatters = new Map<string, Intl.DateTimeFormat>()
function formatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`
  let cached = formatters.get(key)
  if (!cached) {
    cached = new Intl.DateTimeFormat(locale, options)
    formatters.set(key, cached)
  }
  return cached
}

/** "1915", "May 1915", "24 May 1915" (per locale), "490 BC". Shows the precision the author wrote, no more. */
export function formatPoint(point: Point, locale = 'en', style: DateStyle = 'long'): string {
  return formatter(locale, formatOptions(point.precision, style, point.year < 0)).format(toDate(point))
}

/** "24 May – 4 November 1918", "1915 – 1918". Same-precision ranges are left to Intl, which merges shared parts. */
export function formatRange(start: Point, end: Point, locale = 'en', style: DateStyle = 'long'): string {
  if (start.precision === end.precision && start.year < 0 === end.year < 0) {
    const options = formatOptions(start.precision, style, start.year < 0)
    // Intl puts thin spaces around the dash: use plain ones, like the mixed-precision branch
    return formatter(locale, options).formatRange(toDate(start), toDate(end)).replace(/[\u2009\u202f]/g, ' ')
  }
  return `${formatPoint(start, locale, style)} – ${formatPoint(end, locale, style)}`
}

/** "21 July" for "--07-21". */
export function formatMonthDay(value: string, locale = 'en', style: DateStyle = 'long'): string {
  const [, month, day] = monthDayPattern.exec(value)!.map(Number)
  const options: Intl.DateTimeFormatOptions = { timeZone: 'UTC', month: style === 'long' ? 'long' : 'short', day: 'numeric' }
  return formatter(locale, options).format(new Date(Date.UTC(2000, month - 1, day)))
}

/** Month and day of a MonthDay. */
export function parseMonthDay(value: string): { month: number; day: number } {
  const [, month, day] = monthDayPattern.exec(value)!.map(Number)
  return { month, day }
}

/**
 * The next time a yearly date comes back, on or after `today` (a local calendar day), and how many days away it is.
 * 29 February comes back on the next leap year.
 */
export function nextOccurrence(value: string, today: Date): { year: number; daysAway: number } {
  const { month, day } = parseMonthDay(value)
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  for (let year = today.getFullYear(); ; year++) {
    if (day > daysInMonth(year, month)) continue
    const time = Date.UTC(year, month - 1, day)
    if (time >= start) return { year, daysAway: Math.round((time - start) / 86_400_000) }
  }
}
