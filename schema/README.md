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
  "categories": [{ "id": "battle", "label": "Battles", "color": "#a3402d" }],
  "periods": [{ "id": "caporetto", "title": "The year of Caporetto", "start": "1917", "end": "1917" }],
  "events": [
    {
      "id": "caporetto",
      "title": "Battle of Caporetto",
      "start": "1917-10-24",
      "end": "1917-11-19",
      "category": "battle",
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
| `categories` | | `{ id, label, color?, description? }`: filters in the story view, lanes in the axis view. |
| `periods` | | `{ id, title, start, end, color?, description? }`: section openers in the story, bands on the axis and the spine. |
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
| `category` | | Id of a category. |
| `period` | | Id of a period. By default an event belongs to the period that contains its start. |
| `importance` | | `1` minor, `2` normal (default), `3` major. |
| `description` | | The story. Blank lines start new paragraphs. |
| `image` | | `{ src, alt, credit? }`. `src` is an https URL or a path inside `public/`. |
| `place` | | `{ name, lat?, lng? }`. |
| `links` | | `[{ label, url }]`: where to read more. |
| `tags` | | Free keywords, matched by the search. |
| `order` | | Tie-breaker between events that start at the same time (lower first). |

## Yearly

`{ id, title, date: "--MM-DD", category?, description?, image?, since? }`. `since` is the first occurrence or
debut (e.g. the year a character first appeared). `--02-29` is allowed.

## Errors and warnings

Errors fail `npm run check:timelines` and the build: schema violations, duplicate ids, unknown categories or
periods, impossible dates, spans that end before they start, a file name that isn't a valid slug.
Warnings are printed only: an event outside every period, an image with an empty `alt`, an `accent` too light
(or too mid-grey) for the spine's lettering to reach 4.5:1.
