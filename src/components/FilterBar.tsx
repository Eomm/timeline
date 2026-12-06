import { ChevronRight, Search, X } from 'lucide-react'
import type { CSSProperties } from 'react'
import { categoryNotes, isDefaultHidden, laneOf, type Filters, type TimelineView } from '../model/view.ts'
import Paragraphs from './Paragraphs.tsx'

interface Props {
  view: TimelineView
  filters: Filters
  onChange(filters: Filters): void
  shownCount: number
}

interface Toggle {
  id: string
  label: string
  color: string
}

interface Group {
  key: string
  /** The category's name, when its toggles need it to be told apart. */
  label?: string
  toggles: Toggle[]
}

/**
 * Search and subcategory toggles, grouped by category. Toggling a subcategory hides or shows its events. Below
 * them, "About the categories" opens what the author wrote about each category and subcategory.
 */
export default function FilterBar({ view, filters, onChange, shownCount }: Props) {
  const { events, defaultHidden } = view
  const toggle = (id: string) => {
    const hidden = filters.hidden.includes(id) ? filters.hidden.filter((h) => h !== id) : [...filters.hidden, id]
    onChange({ ...filters, hidden })
  }
  const counts = new Map<string, number>()
  for (const event of events) counts.set(laneOf(event), (counts.get(laneOf(event)) ?? 0) + 1)

  const groups: Group[] = view.categories
    .map((category) => {
      const toggles = view.subcategories.filter((s) => s.category.id === category.id && counts.has(s.id))
      return {
        key: category.id,
        label: toggles.some((s) => s.label !== category.label) ? category.label : undefined,
        toggles: toggles.map(({ id, label, color }) => ({ id, label, color })),
      }
    })
    .filter((group) => group.toggles.length)
  if (groups.length && counts.has('none')) {
    groups.push({ key: 'none', toggles: [{ id: 'none', label: 'Other', color: 'var(--ink-soft)' }] })
  }

  const notes = categoryNotes(view, new Set(counts.keys()))

  const filtered = filters.query !== '' || filters.hidden.length > 0
  const changed = filters.query !== '' || !isDefaultHidden(filters.hidden, defaultHidden)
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
      {groups.length > 0 && (
        <ul className="category-toggles" aria-label="Categories">
          {groups.map((group) => (
            <li key={group.key} className="category-group">
              {group.label && (
                <span className="category-group-label" id={`category-group-${group.key}`}>
                  {group.label}
                </span>
              )}
              <ul className="category-group-toggles" aria-labelledby={group.label ? `category-group-${group.key}` : undefined}>
                {group.toggles.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="category-toggle"
                      aria-pressed={!filters.hidden.includes(item.id)}
                      onClick={() => toggle(item.id)}
                      style={{ '--category': item.color } as CSSProperties}
                    >
                      <span className="swatch" aria-hidden="true" />
                      {item.label}
                      <span className="count">{counts.get(item.id)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      <p className="filter-status" aria-live="polite">
        {filtered ? `${shownCount} of ${events.length} events` : `${events.length} events`}
        {changed && (
          <button type="button" className="quiet-button" onClick={() => onChange({ query: '', hidden: [...defaultHidden] })}>
            <X aria-hidden="true" size={16} />
            {defaultHidden.length ? 'Reset filters' : 'Clear filters'}
          </button>
        )}
      </p>
      {notes.length > 0 && (
        <details className="category-notes">
          <summary className="quiet-button">
            <ChevronRight aria-hidden="true" size={16} />
            About the categories
          </summary>
          <dl>
            {notes.map(({ category, subcategories }) => (
              <div key={category.id} className="category-note">
                <dt>
                  <span className="category-note-swatches" aria-hidden="true">
                    {subcategories.map((s) => (
                      <span key={s.id} className="swatch" style={{ '--category': s.color } as CSSProperties} />
                    ))}
                  </span>
                  {category.label}
                </dt>
                {category.description && (
                  <dd>
                    <Paragraphs className="category-note-text" text={category.description} />
                  </dd>
                )}
                {subcategories
                  .filter((s) => s.description)
                  .map((s) => (
                    <dd key={s.id} className="category-note-sub">
                      {s.label !== category.label && <span className="category-note-sublabel">{s.label}</span>}
                      <Paragraphs className="category-note-text" text={s.description} />
                    </dd>
                  ))}
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  )
}
