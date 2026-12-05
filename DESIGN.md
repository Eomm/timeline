---
name: Timeline
description: Timelines of sagas, games and history, each a volume on a shelf whose spine is the rail you read along.
colors:
  board: "#eceef1"
  board-deep: "#dfe3e9"
  ink: "#1b2233"
  ink-soft: "#4a5368"
  rule: "#c3c9d4"
  house-cloth: "#2d4a7a"
  gilt: "#f7e9b4"
  night-board: "#141923"
  night-ink: "#e3e6ed"
  night-ink-soft: "#a7aebe"
  night-rule: "#2b3345"
  night-house: "#9bb8ea"
typography:
  display:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(2.75rem, 2rem + 4vw, 5.25rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "2.4rem"
    fontWeight: 800
    lineHeight: 1
  title:
    fontFamily: "Literata Variable, Georgia, serif"
    fontSize: "1.25rem"
    fontWeight: 650
    lineHeight: 1.3
  body:
    fontFamily: "Literata Variable, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.62
  label:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    letterSpacing: "0.01em"
  label-small:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
  date:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
    fontFeature: "tnum"
  wordmark:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(3.5rem, 2rem + 7vw, 7.5rem)"
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: "-0.015em"
  spine-shelf:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(1.7rem, 1.2rem + 1.4vw, 2.6rem)"
    fontWeight: 800
    lineHeight: 1
  spine-rail:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "2rem"
    fontWeight: 800
    lineHeight: 1
  spine-flat:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1
  spine-band:
    fontFamily: "Big Shoulders Variable, Arial Narrow, sans-serif"
    fontSize: "1.4rem"
    fontWeight: 800
    lineHeight: 1
  code:
    fontFamily: "ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "0.88em"
rounded:
  hairline: "1px"
  focus: "2px"
  sm: "3px"
  md: "4px"
  pill: "999px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
  "6": "2.25rem"
  "7": "3.5rem"
  "8": "5rem"
components:
  view-switch-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.board}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "2.5rem"
  quiet-button:
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "2.25rem"
    padding: "0 0.75rem"
  category-toggle:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "2.25rem"
    padding: "0 0.75rem"
  search-field:
    backgroundColor: "{colors.board}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "2.75rem"
  rail-spine:
    textColor: "{colors.gilt}"
    width: "92px"
  shelf-board:
    backgroundColor: "{colors.ink}"
    height: "10px"
  shelf-board-night:
    backgroundColor: "{colors.night-rule}"
    height: "10px"
---

# Design System: Timeline

## Overview

**Creative North Star: "The Collector's Shelf"**

Every timeline is a volume in a numbered series, the way film or history fans keep a row of Criterion or Osprey spines. The index is the shelf, in chronological order of each timeline's start, and every volume carries its number ("No. 1") on the spine, in the catalogue and on the page rail. A spine is a solid field of bookcloth in the timeline's own colour, its title running up it, its years stamped at the foot in gilt, and its events ticked along it at their true position in time. Opening a volume carries that spine to the left edge of the page, where it stays as the mini-map you read along. Inside is the booklet: a calm reading column set like the track listing of a box set, with dates in a margin column and period openers as section heads.

The world owns the frame (shelf, spine, openers, dates, chart bands) and leaves the reading column quiet: a reading serif at a real measure, on a cool board-grey ground, with navy ink. Light and dark follow the reader's system setting. A round sun/moon button beside the wordmark and the timeline title switches to the opposite scheme, and switching back returns to following the system. Night mode keeps the same cloth and gilt on a deep board drawn from the navy ink (#141923).

**Key Characteristics:**
- Solid cloth fields, no gradients, no glass, no cards.
- Everything to scale: spine ticks, the rail's bracket and the axis view are real time, never decoration.
- Two voices: a condensed display face for anything you scan (spines, openers, dates, controls) and a reading serif for anything you read.
- Each timeline brings its own colour; the house blue is only the site's own chrome.

## Colors

A restrained board-and-ink palette, so each timeline's cloth is the one strong colour on the page.

### Primary
- **Timeline Cloth** (per timeline, the JSON's `accent`; e.g. #b02e26 Street Fighter, #3d6b4f Italian Front): the spine on the shelf and on the page, solid period bands on the axis, and (mixed 16% into the board) the wash behind a selected event or the next yearly date.
- **House Cloth** (#2d4a7a; night #9bb8ea): the wordmark, focus rings, the caret and form accents, and the cloth of a timeline that sets no accent.
- **Gilt** (#f7e9b4): lettering on dark cloth only: spine titles, years, rail labels and solid period bands.

### Neutral
- **Board** (#eceef1; night #141923): the page ground.
- **Board Deep** (#dfe3e9; night #0f131b): reserved for recessed areas.
- **Ink** (#1b2233; night #e3e6ed): text and the active view switch. By day it is also the shelf board; at night the board turns to the night rule (#2b3345), so it is never a bright bar.
- **Ink Soft** (#4a5368; night #a7aebe): secondary text, meta lines and quiet controls (at least 6.8:1 on board).
- **Rule** (#c3c9d4; night #2b3345): hairline dividers between entries, field borders and axis gridlines.

### Named Rules
**The One Cloth Rule.** On a timeline page, the timeline's accent is the only saturated field. Category colours appear only as small swatches and chart marks, always next to their label.

**The Legible Lettering Rule.** Spine lettering is gilt or ink, whichever contrasts more with the cloth (`spineInk()` in `src/lib/color.ts`). An accent must be dark enough to give gilt at least 4.5:1. If it isn't, darken the accent; never lower the bar.

## Typography

**Display Font:** Big Shoulders (variable, with an optical-size axis; Arial Narrow fallback)
**Body Font:** Literata (variable, with an optical-size axis; Georgia fallback)

**Character:** Big Shoulders is the condensed, poster-cut voice of spines and catalogue numbers. Literata is a screen-born book face that keeps long stories comfortable. They never swap roles.

### Hierarchy
- **Display** (800, clamp(2.75rem, 2rem + 4vw, 5.25rem), 0.92): the timeline title. The wordmark goes up to 7.5rem.
- **Headline** (800, 2.4rem, 1): period openers, "Every year", and the titles of major events (importance 3).
- **Title** (Literata 650, 1.25rem, 1.3): event titles. Minor events step down to 1.0625rem at weight 600.
- **Body** (Literata 400, 1.0625rem, 1.62): descriptions and introductions, limited to a 68ch measure.
- **Date** (Big Shoulders 700, 1.25rem, tabular numerals): the margin date, the facts row and axis ticks.
- **Label** (Big Shoulders 600, 1rem): buttons, toggles, chips, band labels. Sentence case, never tracked caps.
- **Label small** (Big Shoulders 700, 0.9375rem): volume numerals, the rail's back link, lane titles, axis ticks.
- **Spine lettering** (Big Shoulders 800): clamp(1.7rem, 1.2rem + 1.4vw, 2.6rem) standing on the shelf, 2rem on the page rail, 1.75rem lying flat on phones, 1.4rem on the phone's top band. The wordmark is clamp(3.5rem, 2rem + 7vw, 7.5rem).

### Named Rules
**The Honest Precision Rule.** A date is shown at the precision the author wrote ("1915", "May 1915", "24 May 1915"), formatted by `Intl` in the timeline's locale. Never pad a partial date into a fake full one.

## Layout

The timeline page is a two-column grid: the sticky spine (92px, full viewport height) and a content column with a header no wider than 60rem. Below the header, a sticky control bar holds the view switch, search and category toggles. The story column is a two-column entry grid: a 9–12rem date margin and the body at 68ch. Periods open with a 4px rule in the timeline's cloth and generous space above (3.5rem), more than below. The index is a masthead (wordmark and one line), then the shelf: spines sized by event count (64–132px wide, clamp(22rem, 62vh, 34rem) tall) standing on a 10px board that runs the full content width as the page's horizon. The numbered catalogue stands on the same board to the right of the spines, its heading level with the spine heads, like the shelf's label card. Topic chips sit under the board. On phones the catalogue drops below the shelf.

The spacing scale runs 0.25 / 0.5 / 0.75 / 1 / 1.5 / 2.25 / 3.5 / 5rem.

At 720px and below the spines lie flat: shelf spines become horizontal bands stacked against a left board, the page spine becomes a sticky top band with a horizontal scale, and entries go to one column.

## Elevation & Depth

Flat: cloth on board, and nothing casts a shadow. Depth is shown by the objects themselves. Headband and tailband are solid 7px borders of darker cloth (the cloth mixed 70% with black). A spine pulled out on hover or focus moves 18px up (10px sideways when lying flat), with no shadow added.

### Named Rules
**The No-Shadow Rule.** Solid fields only. If something needs to read as lifted, move it; don't shade it.

## Shapes

Square cloth, round controls. Spines, bands and chart bars have no radius. Interactive controls (buttons, toggles, search, view switch) are full pills (999px). Selected tints and figures get a barely-there 3–4px radius. Category swatches are 0.7em squares with a 1px radius. Point events on the axis are diamonds and spans are bars, so shape tells a moment from a span.

## Components

### Shelf Spine (signature)
A link styled as a book spine: the cloth background, the volume numeral at the head, the vertical title, gilt years at the foot and a 22px tick scale along the right edge (periods as alternating bands, events as hairlines or bars by importance). On hover or focus it pulls out 18px with a 420ms ease-out. It shares a `view-transition-name` with the page spine, so opening a timeline carries the spine to the page edge.

### Page Spine (rail)
A sticky aside in the timeline's cloth: a back link, the vertical title, a proportional scale with period buttons laid over it, a 2px bracket around what is on screen (it follows scrolling in the story view and the window in the axis view), and the years at the foot. Clicking the scale jumps to that moment.

### Entry (track listing)
A date margin column and a body: title, meta line (category swatch and label, place with a pin icon), paragraphs, optional figure, then quiet actions (external links, "Copy link"). Importance changes the scale only (headline for major events, smaller for minor ones), never the container. A selected entry gets the cloth wash.

### Buttons and toggles
- **Quiet button:** ink-soft label in Big Shoulders on a pill. On hover the ink darkens over a 7% ink wash.
- **Category toggle:** one per subcategory: a pill with a swatch, label and count. When on, it is tinted by the subcategory. When off, it is struck through with a hollow swatch. A category's toggles sit together, after the category's name in small soft display type when their labels need it ("Core team: JP releases, EU releases").
- **View switch:** two pill links. The current one is solid ink with board text.

### Inputs
The search field is a pill with a 1px rule border and a leading search icon. On focus the border turns house blue with a 2px house-tinted outline.

### Axis chart
Ticks across the top (Big Shoulders, adaptive from millennia down to days), solid period bands in cloth alternating with a 26% wash, and one lane per subcategory with a swatch label. Items are buttons packed into rows so labels never collide. The selected item gets the wash and an underline, and its full entry appears below the chart, never in an overlay.

## Do's and Don'ts

### Do:
- **Do** give every timeline its own `accent`, dark enough for gilt lettering (at least 4.5:1).
- **Do** keep the spine, its bracket and the axis strictly to scale.
- **Do** use Big Shoulders for dates and controls, and Literata for anything longer than a line.
- **Do** put focus rings, selection, caret and scrollbars in the house palette.
- **Do** keep motion to the spine: the shelf-to-page view transition and the pull on hover or focus, both disabled under `prefers-reduced-motion`.

### Don't:
- **Don't** wrap events in cards, add a coloured bar down one side of a box, or nest containers.
- **Don't** add eyebrow or kicker labels, all-caps tracked labels, or middle-dot meta strings.
- **Don't** add scroll-triggered entrance animations to entries or sections.
- **Don't** show category or period colour without its text label.
- **Don't** open event details in a modal: the story is inline, and the axis shows it below the chart.
