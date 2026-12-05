import type { CSSProperties } from 'react'
import { formatMonthDay, nextOccurrence, parseMonthDay } from '../model/time.ts'
import type { CategoryView } from '../model/view.ts'
import type { YearlyEvent } from '../model/timeline.gen.ts'
import Paragraphs from './Paragraphs.tsx'

interface Props {
  yearly: YearlyEvent[]
  categories: CategoryView[]
  locale: string
  /** Defaults to now; injectable for tests and screenshots. */
  today?: Date
}

const monthName = (month: number, locale: string) =>
  new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, month - 1, 1)))

/** The days that come back every year, month by month, with the next one called out. */
export default function YearlyCalendar({ yearly, categories, locale, today = new Date() }: Props) {
  if (!yearly.length) return null
  const upcoming = yearly
    .map((item) => ({ item, ...nextOccurrence(item.date, today) }))
    .sort((a, b) => a.daysAway - b.daysAway)
  const next = upcoming[0]
  const months = Array.from({ length: 12 }, (_, i) => i + 1)
    .map((month) => ({
      month,
      items: yearly
        .filter((item) => parseMonthDay(item.date).month === month)
        .sort((a, b) => parseMonthDay(a.date).day - parseMonthDay(b.date).day),
    }))
    .filter(({ items }) => items.length)
  const when = (days: number) => (days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`)
  return (
    <section className="yearly" aria-labelledby="yearly-title">
      <h2 id="yearly-title" className="opener-title">
        Every year
      </h2>
      <p className="yearly-next">
        Next: <strong>{next.item.title}</strong>, {formatMonthDay(next.item.date, locale)} ({when(next.daysAway)})
      </p>
      <ol className="yearly-months">
        {months.map(({ month, items }) => (
          <li key={month} className="yearly-month">
            <h3>{monthName(month, locale)}</h3>
            <ul>
              {items.map((item) => {
                const category = categories.find((c) => c.id === item.category)
                return (
                  <li
                    key={item.id}
                    id={`event-${item.id}`}
                    className="yearly-item"
                    data-next={item.id === next.item.id || undefined}
                    style={category ? ({ '--category': category.color } as CSSProperties) : undefined}
                  >
                    <span className="yearly-day">{parseMonthDay(item.date).day}</span>
                    <span className="yearly-text">
                      <span className="yearly-title">{item.title}</span>
                      <Paragraphs className="yearly-description" text={item.description} />
                    </span>
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  )
}
