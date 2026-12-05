# timeline

Timelines of sagas, games and history, published as a static website: each one is told in order (the story view)
and drawn to scale (the axis view). Live at <https://eomm.github.io/timeline/>.

## Add a timeline

1. Create `timelines/<slug>.json`. The file name is the URL (`timelines/italian-front-ww1.json` →
   `/timeline/italian-front-ww1/`): lowercase letters, digits and dashes.
2. Start it with `"$schema": "../schema/timeline.schema.json"` so your editor autocompletes and checks it.
   The format is explained in [`schema/README.md`](schema/README.md); the two samples in `timelines/` use every feature.
3. Run `npm run check:timelines` (or `npm run dev` and look at the page), then open a pull request.
   Merging to `main` deploys the site.

With Claude Code, the `create-timeline` skill (`.claude/skills/create-timeline/`) walks through the whole process:
ask for something like "create a timeline of the Apollo program" and it researches the facts, writes the file from
a template, validates it and lists anything it could not verify.

## Development

Requirements: Node.js >= 22.18 (see `.nvmrc`); scripts in `scripts/` run with Node's built-in TypeScript support.

```sh
npm install
npm run dev              # dev server; reloads when a timeline changes, shows its errors in the page
npm run build            # type-check and build to dist/
npm run preview          # serve the production build
npm run lint             # lint the sources
npm run typecheck        # type-check only (app and scripts)
npm test                 # unit tests (dates, ticks, validation)
npm run check:timelines  # validate timelines/*.json (schema + checks)
npm run gen              # regenerate the types and the validator after a schema change
```

The site is served under `/timeline/` by default; set `BASE_PATH` to build for a different base path.

## How it works

- `schema/timeline.schema.json` is the source of truth. `npm run gen` turns it into TypeScript types
  (`src/model/timeline.gen.ts`) and a standalone validator (`src/model/validate-timeline.gen.js`, no Ajv at runtime);
  CI fails when they are out of date.
- `src/model/checks.ts` adds what JSON Schema can't express: unique ids, known categories and periods, real dates
  (no 30 February, no year 0), spans that end after they start.
- The Vite plugin `scripts/vite-plugin-timelines.ts` validates every timeline when the site is built (an error fails
  the build) and emits:
  - `data/index.json` (the list) and `data/<slug>.json` (each timeline, events sorted);
  - `<slug>/index.html` and `<slug>/axis/index.html`: a real page per timeline, with its title, description and
    Open Graph tags;
  - `404.html`, the single-page-app fallback for any other link.
- Dates never go through JS `Date` arithmetic: `src/model/time.ts` maps partial dates (`1915`, `1915-05`,
  `1915-05-24`, BCE years) to a continuous axis and formats them with `Intl` at the precision the author wrote.
- `.github/workflows/deploy.yml` lints, tests, checks and builds every push and pull request, and deploys `main` to
  GitHub Pages.

## Design

`PRODUCT.md` describes who the site is for, `DESIGN.md` the visual system ("the Collector's Shelf": each timeline is a
volume whose spine is the rail you read along). The `.claude/skills/` folder holds the frontend skills used to design
it (Impeccable, frontend-design, modern-web-guidance).
