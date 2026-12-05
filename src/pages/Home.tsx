import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLoaderData } from 'react-router'
import ShelfSpine from '../components/ShelfSpine.tsx'
import ThemeToggle from '../components/ThemeToggle.tsx'
import type { TimelineSummary } from '../model/summary.ts'
import { yearSpan } from '../model/view.ts'

const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** The index: every timeline as a spine on the shelf, then the same list as readable entries. */
export default function Home() {
  const timelines = useLoaderData() as TimelineSummary[]
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string>()
  useEffect(() => {
    document.title = 'Timeline'
  }, [])

  const tags = useMemo(() => [...new Set(timelines.flatMap((t) => t.tags))].sort(), [timelines])
  const shown = timelines.filter(
    (t) =>
      (!tag || t.tags.includes(tag)) &&
      normalize([t.title, t.subtitle, ...t.tags].join(' ')).includes(normalize(query.trim())),
  )

  return (
    <main className="home">
      <header className="masthead">
        <h1 className="wordmark">Timeline</h1>
        <p className="masthead-line">Sagas, games and history, each told in order and drawn to scale. Pick a spine.</p>
        <ThemeToggle />
      </header>

      {timelines.length === 0 ? (
        <p className="empty">
          No timelines yet. Add a JSON file to the <code>timelines/</code> folder; <code>schema/README.md</code> explains the format.
        </p>
      ) : (
        <div className="home-body">
          <div className="shelf-unit">
            <nav className="shelf" aria-label="Timelines">
              <ul className="shelf-row">
                {shown.map((summary) => (
                  <li key={summary.slug}>
                    <ShelfSpine summary={summary} />
                  </li>
                ))}
              </ul>
            </nav>
            <section className="catalogue" aria-labelledby="catalogue-title">
              <h2 id="catalogue-title" className="catalogue-title">
                On the shelf
              </h2>
              {shown.length === 0 ? (
                <p className="empty">
                  Nothing on the shelf matches.{' '}
                  <button type="button" className="text-button" onClick={() => (setQuery(''), setTag(undefined))}>
                    Show all timelines
                  </button>
                </p>
              ) : (
                <ol className="catalogue-list">
                  {shown.map((summary) => (
                    <li key={summary.slug} className="catalogue-item">
                      <span className="catalogue-number">No. {summary.volume}</span>
                      <span className="catalogue-span">{yearSpan(summary.start, summary.end, summary.locale ?? 'en')}</span>
                      <div>
                        <h3>
                          <Link to={`/${summary.slug}`} viewTransition>
                            {summary.title}
                          </Link>
                        </h3>
                        {summary.subtitle && <p>{summary.subtitle}</p>}
                        <p className="catalogue-counts">
                          {summary.eventCount} {summary.eventCount === 1 ? 'event' : 'events'}
                          {summary.yearlyCount > 0 && `, ${summary.yearlyCount} yearly ${summary.yearlyCount === 1 ? 'date' : 'dates'}`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
          {(timelines.length > 6 || tags.length > 1) && (
            <div className="shelf-filters">
              {timelines.length > 6 && (
                <label className="search">
                  <Search aria-hidden="true" size={18} />
                  <span className="visually-hidden">Search timelines</span>
                  <input type="search" placeholder="Search timelines" value={query} onChange={(e) => setQuery(e.target.value)} />
                </label>
              )}
              <ul className="tag-toggles" aria-label="Topics">
                {tags.map((t) => (
                  <li key={t}>
                    <button type="button" className="tag-toggle" aria-pressed={tag === t} onClick={() => setTag(tag === t ? undefined : t)}>
                      {t}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <footer className="colophon">
        <p>
          Every timeline is a JSON file, checked against a schema when the site is built.{' '}
          <a href="https://github.com/Eomm/timeline">Add one on GitHub</a>.
        </p>
      </footer>
    </main>
  )
}
