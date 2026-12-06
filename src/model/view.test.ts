import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Timeline } from './timeline.gen.ts'
import { categoryNotes, matches, readFilters, timelineView, writeFilters } from './view.ts'

const timeline: Timeline = {
  title: 'Test',
  categories: [
    {
      id: 'core',
      label: 'Core team',
      color: '#a3402d',
      description: 'The team that built the series.',
      subcategories: [
        { id: 'core-jp', label: 'JP releases', description: 'First releases, in Japan.' },
        { id: 'core-eu', label: 'EU releases', color: '#6e2a1e', hidden: true },
      ],
    },
    { id: 'remake', label: 'Remakes' },
    { id: 'battle', label: 'Battles', subcategories: [{ id: 'battle', label: 'Battles' }] },
  ],
  events: [
    { id: 'a', title: 'A', date: '1987', subcategory: 'core-jp' },
    { id: 'b', title: 'B', date: '1997', subcategory: 'core-eu', categories: ['remake', 'core'] },
    { id: 'c', title: 'C', date: '1998', subcategory: 'battle' },
    { id: 'd', title: 'D', date: '1999' },
  ],
}

describe('timelineView', () => {
  const view = timelineView(timeline)
  const event = (id: string) => view.events.find((e) => e.id === id)!

  it('lists subcategories with their colour, falling back to the category', () => {
    assert.deepEqual(
      view.subcategories.map((s) => [s.id, s.color, s.fullLabel]),
      [
        ['core-jp', '#a3402d', 'Core team · JP releases'],
        ['core-eu', '#6e2a1e', 'Core team · EU releases'],
        ['battle', view.categories[2].color, 'Battles'],
      ],
    )
    assert.deepEqual(view.defaultHidden, ['core-eu'])
  })
  it('gives each event its subcategory and every category, the inherited one included', () => {
    assert.equal(event('a').subcategoryView?.id, 'core-jp')
    assert.deepEqual(event('a').categoryViews.map((c) => c.id), ['core'])
    assert.deepEqual(event('b').categoryViews.map((c) => c.id), ['core', 'remake'])
    assert.deepEqual(event('d').categoryViews, [])
  })
  it('filters by subcategory and searches category names', () => {
    assert.equal(matches(event('a'), { query: '', hidden: ['core-eu'] }), true)
    assert.equal(matches(event('b'), { query: '', hidden: ['core-eu'] }), false)
    assert.equal(matches(event('d'), { query: '', hidden: ['none'] }), false)
    assert.equal(matches(event('b'), { query: 'remakes', hidden: [] }), true)
    assert.equal(matches(event('a'), { query: 'remakes', hidden: [] }), false)
  })
  it('explains the categories readers see, when there is something to say', () => {
    const notes = categoryNotes(view, new Set(['core-jp', 'core-eu', 'battle', 'none']))
    // remake has no subcategory, battle no description
    assert.deepEqual(
      notes.map((n) => [n.category.id, n.subcategories.map((s) => s.id)]),
      [['core', ['core-jp', 'core-eu']]],
    )
    // only the subcategories with events
    assert.deepEqual(categoryNotes(view, new Set(['core-eu']))[0].subcategories.map((s) => s.id), ['core-eu'])
    assert.deepEqual(categoryNotes(view, new Set()), [])
    // a subcategory's own description is enough
    const own = timelineView({ ...timeline, categories: [{ id: 'x', label: 'X', subcategories: [{ id: 'y', label: 'Y', description: 'Y.' }] }] })
    assert.deepEqual(categoryNotes(own, new Set(['y'])).map((n) => n.category.id), ['x'])
  })
})

describe('filters in the URL', () => {
  const defaults = ['core-eu']
  const url = (filters: Parameters<typeof writeFilters>[1]) => writeFilters(new URLSearchParams(), filters, defaults).toString()

  it('applies the default hidden subcategories when the URL says nothing', () => {
    assert.deepEqual(readFilters(new URLSearchParams(''), defaults), { query: '', hidden: ['core-eu'] })
    assert.deepEqual(readFilters(new URLSearchParams('hide='), defaults), { query: '', hidden: [] })
    assert.deepEqual(readFilters(new URLSearchParams('hide=core-jp'), defaults), { query: '', hidden: ['core-jp'] })
  })
  it('writes only what differs from the defaults', () => {
    assert.equal(url({ query: '', hidden: ['core-eu'] }), '')
    assert.equal(url({ query: '', hidden: [] }), 'hide=')
    assert.equal(url({ query: 'ff', hidden: ['core-jp', 'core-eu'] }), 'q=ff&hide=core-jp%2Ccore-eu')
  })
  it('round-trips', () => {
    for (const hidden of [[], ['core-eu'], ['core-jp']]) {
      assert.deepEqual(readFilters(new URLSearchParams(url({ query: '', hidden })), defaults).hidden, hidden)
    }
  })
})

describe('stacked periods', () => {
  const view = timelineView({
    title: 'Stacked',
    periods: [
      { id: 'famicom', title: 'Famicom', start: '1987', end: '1990' },
      { id: 'snes', title: 'Super Famicom', start: '1991', end: '1996' },
      { id: 'square', title: 'Square', start: '1987', end: '2003-03' },
      { id: 'ps1', title: 'PlayStation', start: '1997', end: '2000' },
      { id: 'ps2', title: 'PlayStation 2', start: '2001', end: '2010' },
      { id: 'square-enix', title: 'Square Enix', start: '2003-04', end: '2010' },
      { id: 'late', title: 'Late', start: '1999', end: '2005' },
    ],
    events: [
      { id: 'ff1', title: 'FF1', date: '1987-12' },
      { id: 'ff6', title: 'FF6', date: '1994', period: 'late' },
      { id: 'ff7', title: 'FF7', date: '1997' },
      { id: 'ff11', title: 'FF11', date: '2002' },
    ],
  })
  const periodsOf = (id: string) => view.events.find((e) => e.id === id)!.periodViews.map((p) => p.id)

  it('puts each period in the first row where it overlaps no other, in the order of the file', () => {
    assert.deepEqual(
      view.periods.map((p) => [p.id, p.row]),
      [
        ['famicom', 0],
        ['snes', 0],
        ['square', 1],
        ['ps1', 0],
        ['ps2', 0],
        ['square-enix', 1],
        ['late', 2],
      ],
    )
    assert.equal(view.periodRows, 3)
  })
  it('alternates the tones along each row, in time order', () => {
    assert.deepEqual(
      view.periods.map((p) => [p.id, p.alternate]),
      [
        ['famicom', false],
        ['snes', true],
        ['square', false],
        ['ps1', false],
        ['ps2', true],
        ['square-enix', true],
        ['late', false],
      ],
    )
  })
  it('lets a later period fill a gap in an upper row', () => {
    const rows = timelineView({
      title: 'Gap',
      periods: [
        { id: 'a', title: 'A', start: '1990', end: '1991' },
        { id: 'long', title: 'Long', start: '1990', end: '1999' },
        { id: 'b', title: 'B', start: '1995', end: '1999' },
      ],
      events: [{ id: 'e', title: 'E', date: '1990' }],
    }).periods.map((p) => p.row)
    assert.deepEqual(rows, [0, 1, 0])
  })
  it('gives each event one period per row, the explicit one winning in its row', () => {
    assert.deepEqual(periodsOf('ff1'), ['famicom', 'square'])
    assert.deepEqual(periodsOf('ff6'), ['snes', 'square', 'late'])
    assert.deepEqual(periodsOf('ff7'), ['ps1', 'square'])
    assert.deepEqual(periodsOf('ff11'), ['ps2', 'square', 'late'])
  })
})
