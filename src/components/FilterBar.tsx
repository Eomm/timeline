import { Search, X } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { CategoryView, EventView, Filters } from '../model/view.ts'

interface Props {
  categories: CategoryView[]
  events: EventView[]
  filters: Filters
  onChange(filters: Filters): void
  shownCount: number
}

/** Search and category toggles. Toggling a category hides or shows its events. */
export default function FilterBar({ categories, events, filters, onChange, shownCount }: Props) {
  const toggle = (id: string) => {
    const hidden = filters.hidden.includes(id) ? filters.hidden.filter((h) => h !== id) : [...filters.hidden, id]
    onChange({ ...filters, hidden })
  }
  const uncategorized = events.some((e) => !e.categoryView)
  const filtered = filters.query !== '' || filters.hidden.length > 0
  return (
    <div className="filter-bar">
      <label className="search">
        <Search aria-hidden="true" size={18} />
        <span className="visually-hidden">Search events</span>
        <input
          type="search"
          placeholder="Search events"
          value={filters.query}
          onChange={(e) => onChange({ ...filters, query: e.target.value })}
        />
      </label>
      {categories.length > 0 && (
        <ul className="category-toggles" aria-label="Categories">
          {[...categories, ...(uncategorized ? [{ id: 'none', label: 'Other', color: 'var(--ink-soft)' }] : [])].map((category) => {
            const count = events.filter((e) => (e.category ?? 'none') === category.id).length
            if (!count) return null
            const on = !filters.hidden.includes(category.id)
            return (
              <li key={category.id}>
                <button
                  type="button"
                  className="category-toggle"
                  aria-pressed={on}
                  onClick={() => toggle(category.id)}
                  style={{ '--category': category.color } as CSSProperties}
                >
                  <span className="swatch" aria-hidden="true" />
                  {category.label}
                  <span className="count">{count}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="filter-status" aria-live="polite">
        {filtered ? (
          <>
            {shownCount} of {events.length} events
            <button type="button" className="quiet-button" onClick={() => onChange({ query: '', hidden: [] })}>
              <X aria-hidden="true" size={16} />
              Clear filters
            </button>
          </>
        ) : (
          `${events.length} events`
        )}
      </p>
    </div>
  )
}
