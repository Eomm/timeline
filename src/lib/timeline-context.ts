import { useOutletContext } from 'react-router'
import type { RefObject } from 'react'
import type { EventView, Filters, TimelineView } from '../model/view.ts'

/** What the spine asks of the current view: jump to a moment, or show a period. */
export interface RailHandlers {
  jump(value: number): void
  period(id: string): void
}

export interface TimelineContext {
  slug: string
  view: TimelineView
  filters: Filters
  setFilters(filters: Filters): void
  /** Events matching the filters, in date order. */
  shown: EventView[]
  /** The event in `?event=`, if any. */
  selectedId?: string
  select(id: string | undefined): void
  /** Link (path + query) to one event in the current view. */
  eventHref(id: string): string
  /** The part of the timeline on screen, drawn as a bracket on the spine. */
  setWindow(window: [number, number] | undefined): void
  railRef: RefObject<RailHandlers | null>
}

export const useTimeline = () => useOutletContext<TimelineContext>()
