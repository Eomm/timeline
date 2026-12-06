import { formatRange } from '../model/time.ts'
import type { PeriodView } from '../model/view.ts'
import Paragraphs from './Paragraphs.tsx'

interface Props {
  period: PeriodView
  locale: string
  /** A period of a secondary row of the stack: a lighter header. */
  secondary?: boolean
}

/** A period's title, dates and description: the opener of its section in the story, the detail of its band on the axis. */
export default function PeriodHeader({ period, locale, secondary }: Props) {
  return (
    <header className="opener" data-secondary={secondary || undefined}>
      <h2 id={`period-${period.id}`} className="opener-title" tabIndex={-1}>
        {period.title}
      </h2>
      <p className="opener-range">{formatRange(period.span.start, period.span.end, locale)}</p>
      <Paragraphs className="opener-text" text={period.description} />
    </header>
  )
}
