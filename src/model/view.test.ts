import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Timeline } from './timeline.gen.ts'
import { matches, readFilters, timelineView, writeFilters } from './view.ts'

const timeline: Timeline = {
  title: 'Test',
  categories: [
    {
      id: 'core',
      label: 'Core team',
      color: '#a3402d',
      subcategories: [
        { id: 'core-jp', label: 'JP releases' },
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
