import { ExternalLink, MapPin } from 'lucide-react'
import type { CSSProperties } from 'react'
import { resolveAsset } from '../data/timelines.ts'
import { eventDate, type EventView } from '../model/view.ts'
import CopyLink from './CopyLink.tsx'
import Paragraphs from './Paragraphs.tsx'

interface Props {
  event: EventView
  locale: string
  /** Link to this event, for the copy button. */
  href: string
  selected?: boolean
  headingLevel?: 2 | 3
}

/** One entry of the track listing: date in the margin, then title, subcategory, story, place and links. */
export default function EventEntry({ event, locale, href, selected, headingLevel = 3 }: Props) {
  const Heading = `h${headingLevel}` as const
  const importance = event.importance ?? 2
  const style = event.subcategoryView ? ({ '--category': event.subcategoryView.color } as CSSProperties) : undefined
  return (
    <article
      id={`event-${event.id}`}
      className="entry"
      data-importance={importance}
      data-selected={selected || undefined}
      aria-current={selected ? 'true' : undefined}
      style={style}
    >
      <p className="entry-date">
        <time dateTime={event.date ?? event.start}>{eventDate(event, locale)}</time>
      </p>
      <div className="entry-body">
        <Heading className="entry-title" tabIndex={-1}>
          {event.title}
        </Heading>
        {(event.subcategoryView || event.place) && (
          <ul className="entry-meta">
            {event.subcategoryView && (
              <li className="entry-category">
                <span className="swatch" aria-hidden="true" />
                {event.subcategoryView.fullLabel}
              </li>
            )}
            {event.place && (
              <li>
                <MapPin aria-hidden="true" size={15} />
                {event.place.name}
              </li>
            )}
          </ul>
        )}
        <Paragraphs className="entry-text" text={event.description} />
        {event.image && (
          <figure className="entry-figure">
            <img src={resolveAsset(event.image.src)} alt={event.image.alt} loading="lazy" decoding="async" />
            {event.image.credit && <figcaption>{event.image.credit}</figcaption>}
          </figure>
        )}
        <div className="entry-actions">
          {event.links?.map((link) => (
            <a key={link.url} className="quiet-button" href={link.url} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" size={16} />
              {link.label}
            </a>
          ))}
          <CopyLink href={href} title={event.title} />
        </div>
      </div>
    </article>
  )
}
