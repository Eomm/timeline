import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkTimeline } from './checks.ts'
import { formatIssue } from './issues.ts'
import { validateTimeline } from './validate.ts'
import type { Timeline } from './timeline.gen.ts'

const base: Timeline = {
  title: 'Test',
  categories: [
    { id: 'front', label: 'Front', subcategories: [{ id: 'battle', label: 'Battles' }] },
    { id: 'navy', label: 'Navy' },
  ],
  periods: [{ id: 'war', title: 'War', start: '1915', end: '1918' }],
  events: [{ id: 'a', title: 'A', date: '1915-05-24', subcategory: 'battle', categories: ['navy'] }],
}

const messages = (data: unknown) => {
  const validation = validateTimeline(data)
  if (!validation.ok) return validation.issues.map(formatIssue)
  const { errors, warnings } = checkTimeline(validation.timeline)
  return [...errors, ...warnings].map(formatIssue)
}

describe('validateTimeline', () => {
  it('accepts a valid timeline', () => assert.deepEqual(messages(base), []))
  it('requires either a date or a span', () => {
    assert.deepEqual(messages({ ...base, events: [{ id: 'a', title: 'A' }] }), [
      'events[0]: needs either "date" (a moment) or "start" and "end" (a span), not both',
    ])
    assert.deepEqual(messages({ ...base, events: [{ id: 'a', title: 'A', date: '1915', start: '1915', end: '1916' }] }), [
      'events[0]: needs either "date" (a moment) or "start" and "end" (a span), not both',
    ])
    assert.equal(messages({ ...base, events: [{ id: 'a', title: 'A', start: '1915' }] }).length, 1)
  })
  it('explains malformed values', () => {
    assert.deepEqual(messages({ ...base, events: [{ id: 'A b', title: 'A', date: 'May 1915' }] }), [
      'events[0].id: must use lowercase letters, digits and dashes (e.g. "battle-of-caporetto")',
      'events[0].date: must be a date: "YYYY", "YYYY-MM" or "YYYY-MM-DD" (negative years are BCE)',
    ])
  })
  it('rejects unknown properties but accepts x- ones', () => {
    assert.deepEqual(messages({ ...base, colour: 'red' }), ['unknown property "colour" (custom data must start with "x-")'])
    assert.deepEqual(messages({ ...base, 'x-note': 'mine' }), [])
  })
})

describe('checkTimeline', () => {
  it('reports impossible dates, reversed spans, unknown refs and duplicate ids', () => {
    const result = messages({
      ...base,
      events: [
        { id: 'a', title: 'A', date: '1915-02-30' },
        { id: 'b', title: 'B', start: '1917', end: '1916', subcategory: 'navy', categories: ['front', 'air'] },
        { id: 'a', title: 'C', date: '1916', period: 'peace' },
      ],
      yearly: [{ id: 'b', title: 'D', date: '--02-30' }],
    })
    assert.deepEqual(result, [
      'events[2].id: duplicate id "a" (also used by events[0])',
      'yearly[0].id: duplicate id "b" (also used by events[1])',
      'events[0].date: "1915-02-30" does not exist (the month has 28 days)',
      'events[1].end: "1916" is before the start "1917"',
      'events[1].subcategory: unknown subcategory "navy"',
      'events[1].categories[1]: unknown category "air"',
      'events[2].period: unknown period "peace"',
      'yearly[0].date: "--02-30" does not exist',
    ])
  })
  it('reports duplicate and reserved subcategory ids', () => {
    const result = messages({
      ...base,
      categories: [
        { id: 'front', label: 'Front', subcategories: [{ id: 'battle', label: 'Battles' }, { id: 'none', label: 'None' }] },
        { id: 'navy', label: 'Navy', subcategories: [{ id: 'battle', label: 'Sea battles' }] },
      ],
    })
    assert.deepEqual(result, [
      'categories[0].subcategories[1].id: "none" is reserved for the lane of events without a subcategory',
      'categories[1].subcategories[0].id: duplicate id "battle" (also used by categories[0].subcategories[0])',
    ])
  })
  it('rejects the old single category on events', () => {
    assert.deepEqual(messages({ ...base, events: [{ id: 'a', title: 'A', date: '1915', category: 'front' }] }), [
      'events[0]: unknown property "category" (custom data must start with "x-")',
    ])
  })
  it('warns about events outside every period', () => {
    assert.deepEqual(messages({ ...base, events: [{ id: 'a', title: 'Late', date: '1920' }] }), [
      'events[0]: "Late" is outside every period',
    ])
  })
  it('warns about an accent that leaves the spine lettering unreadable', () => {
    assert.deepEqual(messages({ ...base, accent: '#3d6b4f' }), [])
    assert.deepEqual(messages({ ...base, accent: '#c4372b' }), [
      'accent: "#c4372b" leaves the spine lettering at 4.4:1 (needs 4.5:1): use a darker or a lighter tone',
    ])
  })
})
