import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  formatMonthDay,
  formatPoint,
  formatRange,
  fromValue,
  monthDayProblem,
  nextOccurrence,
  parsePoint,
  pointProblem,
  toValue,
} from './time.ts'

describe('parsePoint', () => {
  it('reads the precision from the number of parts', () => {
    assert.deepEqual(parsePoint('1915'), { year: 1915, precision: 'year' })
    assert.deepEqual(parsePoint('1915-05'), { year: 1915, month: 5, precision: 'month' })
    assert.deepEqual(parsePoint('1915-05-24'), { year: 1915, month: 5, day: 24, precision: 'day' })
    assert.deepEqual(parsePoint('-490-09-12'), { year: -490, month: 9, day: 12, precision: 'day' })
  })
  it('throws on a malformed date', () => assert.throws(() => parsePoint('May 1915')))
})

describe('pointProblem', () => {
  it('accepts real dates', () => {
    for (const value of ['1915', '2000-02-29', '-1', '-44-03-15']) assert.equal(pointProblem(value), undefined)
  })
  it('rejects year 0 and impossible days', () => {
    assert.match(pointProblem('0')!, /no year 0/)
    assert.match(pointProblem('1915-02-30')!, /does not exist/)
    assert.match(pointProblem('1900-02-29')!, /does not exist/)
  })
  it('handles BCE leap years (1 BCE is astronomical year 0, a leap year)', () => {
    assert.equal(pointProblem('-1-02-29'), undefined)
    assert.match(pointProblem('-2-02-29')!, /does not exist/)
  })
})

describe('monthDayProblem', () => {
  it('accepts 29 February and rejects 30 February', () => {
    assert.equal(monthDayProblem('--02-29'), undefined)
    assert.match(monthDayProblem('--02-30')!, /does not exist/)
  })
})

describe('toValue', () => {
  it('covers the whole precision', () => {
    assert.equal(toValue(parsePoint('1918'), 'start'), 1918)
    assert.equal(toValue(parsePoint('1918'), 'end'), 1919)
    assert.equal(toValue(parsePoint('1918-12'), 'end'), 1919)
    assert.equal(toValue(parsePoint('1918-01-01'), 'start'), 1918)
  })
  it('orders dates consistently across precisions', () => {
    const values = ['1915', '1915-05', '1915-05-24', '1915-06', '1916'].map((v) => toValue(parsePoint(v)))
    assert.deepEqual(values, [...values].sort((a, b) => a - b))
  })
  it('is continuous across the BCE/CE boundary', () => {
    assert.equal(toValue(parsePoint('-1'), 'end'), toValue(parsePoint('1'), 'start'))
    assert.ok(toValue(parsePoint('-490')) < toValue(parsePoint('-44')))
  })
  it('round-trips through fromValue', () => {
    for (const value of ['1915-05-24', '2000-12-31', '-44-03-15', '1-01-01']) {
      assert.deepEqual(fromValue(toValue(parsePoint(value)), 'day'), parsePoint(value))
    }
  })
})

describe('formatting', () => {
  it('shows the precision the author wrote', () => {
    assert.equal(formatPoint(parsePoint('1915'), 'en-GB'), '1915')
    assert.equal(formatPoint(parsePoint('1915-05'), 'en-GB'), 'May 1915')
    assert.equal(formatPoint(parsePoint('1915-05-24'), 'en-GB'), '24 May 1915')
    assert.equal(formatPoint(parsePoint('1915-05-24'), 'en-US'), 'May 24, 1915')
    assert.equal(formatPoint(parsePoint('1915-05-24'), 'it'), '24 maggio 1915')
  })
  it('formats years before 100 and BCE years', () => {
    assert.equal(formatPoint(parsePoint('79'), 'en'), '79')
    assert.equal(formatPoint(parsePoint('-490'), 'en'), '490 BC')
  })
  it('merges the shared parts of a range', () => {
    assert.equal(formatRange(parsePoint('1918-10-24'), parsePoint('1918-11-03'), 'en-GB'), '24 October – 3 November 1918')
    assert.equal(formatRange(parsePoint('1915'), parsePoint('1918'), 'en'), '1915 – 1918')
    assert.equal(formatRange(parsePoint('1916-05-15'), parsePoint('1916-06'), 'en-GB'), '15 May 1916 – June 1916')
  })
  it('formats yearly dates', () => assert.equal(formatMonthDay('--07-21', 'en-US'), 'July 21'))
})

describe('nextOccurrence', () => {
  it('is today, later this year or next year', () => {
    const today = new Date(2026, 6, 21)
    assert.deepEqual(nextOccurrence('--07-21', today), { year: 2026, daysAway: 0 })
    assert.deepEqual(nextOccurrence('--07-22', today), { year: 2026, daysAway: 1 })
    assert.deepEqual(nextOccurrence('--07-20', today), { year: 2027, daysAway: 364 })
  })
  it('waits for a leap year for 29 February', () => {
    assert.equal(nextOccurrence('--02-29', new Date(2026, 0, 1)).year, 2028)
  })
})

describe('ticks', async () => {
  const { ticks } = await import('./ticks.ts')
  it('uses years over a long span and months over a short one', () => {
    const long = ticks(1915, 1919, 400)
    assert.deepEqual(long.map((t) => t.label), ['1915', '1916', '1917', '1918', '1919'])
    const short = ticks(toValue(parsePoint('1917-10')), toValue(parsePoint('1918-02')), 800, 'en-GB')
    assert.ok(short.some((t) => t.label === '1918' && t.major))
    assert.ok(short.some((t) => t.label === 'Nov 1917'))
  })
  it('uses days when zoomed in', () => {
    const days = ticks(toValue(parsePoint('1917-10-20')), toValue(parsePoint('1917-11-05')), 1200, 'en-GB')
    assert.ok(days.some((t) => /^\d+ Oct$/.test(t.label)))
    assert.ok(days.some((t) => t.label === 'Nov 1917' && t.major))
  })
  it('handles BCE spans', () => {
    const bce = ticks(toValue(parsePoint('-500')), toValue(parsePoint('100')), 600)
    assert.ok(bce.some((t) => /BC/.test(t.label)))
  })
})
