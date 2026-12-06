# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Static site (Vite + React 19 + TypeScript, plain CSS) that publishes timelines from `timelines/<slug>.json`, each
shown as a story view (`/<slug>/`) and a to-scale axis view (`/<slug>/axis`). Deployed to GitHub Pages under
`/timeline/`.

## Commands

Node >= 22.18 (`.nvmrc` pins 24). Scripts in `scripts/` and the tests run with Node's built-in TypeScript support
(no build step), so relative imports must keep their `.ts` extension.

```sh
npm run dev              # dev server; reloads on timeline changes and shows validation errors in the page
npm run build            # tsc -b && vite build (validates timelines; an error fails the build)
npm run lint
npm run typecheck
npm test                 # node --test over src/**/*.test.ts and scripts/**/*.test.ts
node --test src/model/time.test.ts   # a single test file
npm run check:timelines  # schema + semantic checks on every timelines/*.json, with JSON paths
npm run gen              # regenerate types + validator after editing schema/timeline.schema.json
```

CI (`.github/workflows/deploy.yml`) runs lint, test, `npm run gen && git diff --exit-code -- src/model`,
`check:timelines` and build. Always run `npm run gen` and commit the result after a schema change. `BASE_PATH`
overrides the base path at build time.

## Architecture

**Schema is the source of truth.** `schema/timeline.schema.json` → `npm run gen` → `src/model/timeline.gen.ts`
(types) and `src/model/validate-timeline.gen.js` (Ajv standalone validator, no Ajv at runtime). Never edit the
`*.gen.*` files by hand. `src/model/checks.ts` adds what the schema can't express (unique ids, known
category/subcategory/period references, real dates, end after start). The format is documented for authors in
`schema/README.md`: update it alongside schema changes.

**Build-time pipeline.** `scripts/load-timelines.ts` (parse + schema + checks; slug = filename) is shared by
`scripts/check-timelines.ts` and the Vite plugin `scripts/vite-plugin-timelines.ts`, which emits
`data/index.json`, `data/<slug>.json` (events pre-sorted), a real `index.html` per timeline and per axis view (title,
description, Open Graph), and `404.html` as the SPA fallback. There is no server.

**Runtime.** `src/data/timelines.ts` is the only module that knows where data comes from (fetches `data/*.json`,
caches per page load, maps 404/HTML fallback to `NotFoundError`). `src/router.tsx` loads the timeline in the
`:slug` route; `TimelineLayout` builds the view and shares it with `StoryView`/`AxisView` through the outlet context
(`src/lib/timeline-context.ts`, `useTimeline()`). Filters (`?hide=`) and the selected event (`?event=`) live in the
URL, so switching views doesn't reload data.

**Model layer (`src/model/`), pure and unit-tested:**
- `time.ts`: partial dates (`1915`, `1915-05`, `1915-05-24`, BCE `-490`, yearly `--07-21`) mapped to a continuous
  numeric axis and formatted with `Intl` at the precision the author wrote. Never use JS `Date` arithmetic for
  timeline dates. There is no year 0; an end covers its whole precision.
- `timeline.ts`: event spans, chronological ordering, period bands (overlapping periods stack in rows).
- `view.ts`: the computed `TimelineView` the pages consume (categories with colours, subcategories as the visible
  lanes/filters, periods, domain). Categories are not shown on their own; subcategories are what readers see and
  filter, and `hidden` subcategories are off by default.
- `ticks.ts`: axis ticks.

## Content and design

- To add or fix a timeline, use the `create-timeline` skill (`.claude/skills/create-timeline/`, with
  `template.json`). The samples in `timelines/` exercise every feature. Content must be factual: don't invent data.
- `PRODUCT.md` (audience, constraints: static only, no analytics, English UI, images optional) and `DESIGN.md`
  (the "Collector's Shelf" visual system: tokens, typography, the spine as the reading rail) govern UI work. Read
  them before changing the frontend; the Impeccable / frontend-design / modern-web-guidance skills in
  `.claude/skills/` were used to design it.
