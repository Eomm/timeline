# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React 19 + TypeScript single-page app, plain CSS. It mirrors the owner's `Eomm/travel-guide` project:
Ajv standalone validator, json-schema-to-typescript, ESLint flat config, Node 24. It is deployed to GitHub Pages
by a GitHub Action under the `/timeline/` base path.

## Users

Public fans and curious readers: people who love a saga, a video game series or a piece of history. They arrive
from a shared link or browse the index for fun, read the story behind the dates, and share a specific moment
with friends. They read at leisure on a phone or a laptop. They are not working through a task.

## Product Purpose

"Timeline" publishes curated timelines. Each one is a JSON file in the repository, validated against a JSON Schema
at build time and turned into its own page. A visitor picks a timeline from the index and explores it, either as
a vertical story (read in order) or as a proportional horizontal axis (see how events relate in time). Success
means a visitor understands the shape of the whole story at a glance, reads the moments they care about, and can
link straight to one event.

## Positioning

Content is data: anyone who can write JSON can add a timeline with a pull request, and the schema guarantees
it renders correctly. The same timeline works as a readable story and as a to-scale chart. The date model goes
beyond calendar dates: partial dates, BCE years, ranges, fictional calendar labels and yearly recurring dates
(character birthdays).

## Operating Context

- Timelines live in `timelines/<slug>.json`, and the filename is the URL slug. Authors edit them in a code editor
  with schema autocompletion and run `npm run check:timelines`.
- Visitors arrive at `/timeline/` (the index), `/timeline/<slug>/` (story view) or `/timeline/<slug>/axis`, often
  with `?event=<id>` deep links.

## Capabilities and Constraints

- English interface. Each timeline's content is in whatever language its author chooses, and its `locale` drives
  date formatting.
- Static hosting only (GitHub Pages): no server, no accounts, no analytics.
- Timelines vary a lot in shape: a few events over 40 years (game releases), or dozens of overlapping ranges over
  3 years (a war). Some have only month-day recurring dates.
- Images are optional, and many timelines will have none. The design must stand on typography and the timeline
  structure alone.

## Evidence on Hand

Two sample timelines are written for v1: the Street Fighter main series (releases + official character
birthdays) and the Italian front of World War I. They use factual data only. There are no testimonials, metrics
or user counts, and none should be invented.

## Product Principles

1. The timeline is the hero: structure and time scale do the explaining, and decoration stays out of the way.
2. Every moment is linkable and shareable.
3. Content first: one schema, many very different subjects, and each timeline is shown in its own colour.
4. Accuracy is visible: dates show their real precision ("1915", "May 1915", "24 May 1915") and never pretend
   to more.

## Accessibility & Inclusion

WCAG 2.2 AA: keyboard navigation through events and both views, visible focus, colour never the only signal
(categories also get labels/shapes), and `prefers-reduced-motion` respected.
