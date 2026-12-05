---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/pages"]
---

# Surface: Timeline site (index shelf, story view, axis view)

Scope: the whole web app: `/` (index), `/:slug` (story), `/:slug/axis` (axis). Visitor mode: Read.
Audience and job: fans and history readers browsing at leisure. They pick a timeline, understand its shape at a glance, read the moments they care about, and share a link to one event.
Constraints: content comes from JSON only. Images are optional (most timelines have none). Per-timeline `accent`. English UI.
Memorable moment: the spine on the shelf becomes the timeline's rail when you open it.
Unresolved: none.

## Direction contract

THESIS: Every timeline is a volume in a numbered series, and its spine is the rail you read along. It refuses the category default of a centred line with alternating cards, and also its opposite, a horizontal carousel of glossy cards.

OWN-WORLD: Cool board-grey ground (#eceef1) with navy ink (#1b2233). Bookcloth spines are solid fields in each timeline's accent, with gilt (#c9a44c) years stamped on them. The house bookcloth blue (#2d4a7a) is used for site chrome. The condensed display face appears on spines, openers and dates; a reading serif is used for the column. There are no cards, shadows or gradients: just solid cloth fields, hairline rules in the booklet, and tabular numerals. Period openers carry a rule in the timeline's cloth. Night mode (confirmed by the user) follows the system setting, with a two-state toggle (system ↔ opposite) beside the wordmark and the timeline title: the ground is #141923 (drawn from the navy ink), the cloth and gilt are unchanged, and the shelf board is a dark plank (#2b3345).

STORY: The visitor sees the collection, recognises a subject by its spine and colour, opens it, sees the whole span on the spine, reads in order or jumps by period, switches to the to-scale axis, and copies the link to one event.

FIRST VIEWPORT: Index: a slim masthead ("Timeline", one line saying what this is), then the shelf: spines standing side by side at about 60vh tall, in chronological order, each with its volume numeral ("No. 1") at the head, the title running up it, gilt span years at the foot and events ticked to scale. The numbered catalogue stands on the same board to the right of the spines, its heading level with the spine heads, like the shelf's label card. The board runs the full content width, with the topic chips under it. Story: a sticky spine band on the left about 88px wide (the mini-map, with the viewport bracket), a header with the title, subtitle, a facts strip (span, events, periods, yearly dates), the description and the Story/To scale switch, then the first period opener and the track listing (a date margin column with the entry title and text).

FORM: Collector's Shelf, grounded candidate 6 of 7 (assigned by the roll). seed:d2f68d7048f96fb9

Signature interaction: a shared-element view transition from the shelf spine to the page spine, and back. Motion grammar: only this transition and the spine's "pull" on hover/focus. No scroll-triggered entrances.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
