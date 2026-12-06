# Timeline format

A timeline is one JSON file in `timelines/`, validated against [`timeline.schema.json`](timeline.schema.json) and
the checks in `src/model/checks.ts`. Run `npm run check:timelines` to see every problem with its JSON path.

```json
{
  "$schema": "../schema/timeline.schema.json",
  "title": "The Italian Front",
  "subtitle": "Italy's war against Austria-Hungary, 1915–1918",
  "description": "First paragraph.\n\nSecond paragraph.",
  "tags": ["history", "world war i"],
  "accent": "#3d6b4f",
  "locale": "en-GB",
  "categories": [
    {
      "id": "army",
      "label": "Army",
      "color": "#a3402d",
      "subcategories": [
        { "id": "battle", "label": "Battles" },
        { "id": "command", "label": "Command", "color": "#8a6a1f", "hidden": true }
      ]
    },
    { "id": "turning-point", "label": "Turning points" }
  ],
  "periods": [{ "id": "caporetto", "title": "The year of Caporetto", "start": "1917", "end": "1917" }],
  "events": [
    {
      "id": "caporetto",
      "title": "Battle of Caporetto",
      "start": "1917-10-24",
      "end": "1917-11-19",
      "subcategory": "battle",
      "categories": ["turning-point"],
      "importance": 3,
      "description": "The story of the event.",
      "place": { "name": "Caporetto (Kobarid)", "lat": 46.247, "lng": 13.579 },
      "links": [{ "label": "On Wikipedia", "url": "https://en.wikipedia.org/wiki/Battle_of_Caporetto" }]
    }
  ],
  "yearly": [{ "id": "unity-day", "title": "National Unity Day", "date": "--11-04", "since": "1919" }]
}
```

## Timeline

| Field | Required | Meaning |
|---|---|---|
| `title` | yes | Name of the timeline (index, page title, link previews). |
| `subtitle` | | One short line under the title. |
| `description` | | Introduction. A blank line (`\n\n`) starts a new paragraph. |
| `tags` | | Keywords that filter the index. |
| `accent` | | The timeline's colour (`#rrggbb`): its spine, period bands and highlights. Pick a mid or dark tone: the spine's lettering switches between gilt and ink to stay readable. |
| `locale` | | BCP 47 tag of the content (`en-GB`, `it`, `ja`), used to format dates. Default `en`. |
| `cover` | | `{ src, alt, credit? }`, used in link previews. |
| `categories` | | `{ id, label, color?, description?, subcategories? }`: groups of events, not shown on their own. See [Categories](#categories). |
| `periods` | | `{ id, title, start, end, color?, description? }`: section openers in the story, bands on the axis and the spine. They may overlap: see [Periods](#periods). |
| `events` | yes | The dated moments, in any order. |
| `yearly` | | Days that come back every year, shown in the "Every year" calendar. |

Any field starting with `x-` is accepted and ignored, for your own notes or data.

## Dates

Write a date with the precision you actually know. The site shows it at exactly that precision.

| Value | Means | Shown as (en-GB) |
|---|---|---|
| `"1915"` | some time in 1915 | 1915 |
| `"1915-05"` | some time in May 1915 | May 1915 |
| `"1915-05-24"` | 24 May 1915 | 24 May 1915 |
| `"-490-09-12"` | 12 September 490 BCE | 12 Sept 490 BC |
| `"--07-21"` (yearly only) | every 21 July | 21 July |

There is no year 0 (1 BCE is `-1`), and impossible days such as `1915-02-30` are rejected. An end covers its
whole precision: a period from `"1916"` to `"1916"` lasts the whole year.

## Events

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique (events and yearly together): lowercase letters, digits, dashes. Used in links: `?event=<id>`. |
| `title` | yes | What happened, in a few words. |
| `date` | one of | A single moment. |
| `start` + `end` | one of | A span (both included). |
| `dateLabel` | | Text shown instead of the date, e.g. a fictional calendar (`"22 BBY"`) or `"Spring 1916"`. The date still places the event on the axis, so for a fictional calendar map its years to numbers (`"-22"`). |
| `subcategory` | | Id of a subcategory: the filter and lane the event is shown in. The event also belongs to its category. |
| `categories` | | Ids of other categories the event belongs to (matched by the search). |
| `period` | | Id of a period. By default an event belongs to the period that contains its start (one per row when periods overlap); the given one replaces the default of its row. |
| `importance` | | `1` minor, `2` normal (default), `3` major. |
| `description` | | The story. Blank lines start new paragraphs. |
| `image` | | `{ src, alt, credit? }`. `src` is an https URL or a path inside `public/`. |
| `place` | | `{ name, lat?, lng? }`. |
| `links` | | `[{ label, url }]`: where to read more. |
| `tags` | | Free keywords, matched by the search. |
| `order` | | Tie-breaker between events that start at the same time (lower first). |

## Categories

Categories group events but are not shown in the timeline: what the reader sees, filters and finds as lanes in
the axis view are their **subcategories**.

- A category is `{ id, label, color?, description?, subcategories? }`. Its `color` is the default colour of its
  subcategories and the colour of its yearly events.
- A subcategory is `{ id, label, color?, description?, hidden? }`. Its id is unique among all subcategories (a
  category and a subcategory may share one). `"hidden": true` hides its events until the reader turns it on.
- An event has at most one `subcategory`, and so belongs to that subcategory's category. `categories` adds
  others. Events without a subcategory go in an "Other" lane.
- When a subcategory's label differs from its category's, the site shows both ("Core team · JP releases"). For a
  category that needs only one lane, give it one subcategory with the same id and label.
- Descriptions are for readers: "About the categories", under the filters, lists each category that has events,
  with its `description` and then the `description` of each of its subcategories that has one. Describe the
  category once; give a subcategory a description only when it adds something (what "EU releases" covers).

In the URL, `?hide=a,b` lists the hidden subcategories. Without `hide` the file's defaults apply, and `?hide=`
shows them all.

## Periods

Periods are named spans of time: an opener in the story, a band on the axis and on the spine. They may overlap,
for example a game series' console generations and its publishers:

```json
"periods": [
  { "id": "famicom", "title": "Famicom", "start": "1987", "end": "1990" },
  { "id": "super-famicom", "title": "Super Famicom", "start": "1991", "end": "1996" },
  { "id": "square", "title": "Square", "start": "1987", "end": "2003-03" },
  { "id": "square-enix", "title": "Square Enix", "start": "2003-04", "end": "2027" }
]
```

- Overlapping periods are stacked in rows of bands. In the order of the list, each period takes the first row
  where it overlaps no other: list the main periods first (here the consoles, then the publishers). A period
  that fits in a gap of an upper row goes there, so keep each row free of gaps.
- An event belongs to one period per row: the one containing its start, or the one named by its `period` in that
  period's row.
- In the story, a new section starts whenever one of an event's periods changes, opened by the periods that
  begin there. Periods of the second row and below get a lighter opener.
- A period's `description` is shown in its opener, and on the axis below the chart when the reader chooses its
  band (or its button on the spine). One or two sentences on what changes in that period.

## Yearly

`{ id, title, date: "--MM-DD", category?, description?, image?, since? }`. `category` is the id of a category. `since` is the first occurrence or
debut (e.g. the year a character first appeared). `--02-29` is allowed.

## Errors and warnings

Errors fail `npm run check:timelines` and the build: schema violations, duplicate ids, unknown categories,
subcategories or periods, impossible dates, spans that end before they start, a file name that isn't a valid slug.
Warnings are printed only: an event outside every period, an image with an empty `alt`, an `accent` too light
(or too mid-grey) for the spine's lettering to reach 4.5:1.
