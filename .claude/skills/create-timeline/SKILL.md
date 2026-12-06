---
name: create-timeline
description: Create, extend or fix a timeline for this site, as a valid `timelines/<slug>.json` that passes `npm run check:timelines`. Use when the user asks to add a timeline (a saga, a movie or game series, a war, a person's life, any history), to add events, periods or birthdays to an existing one, or to fix a timeline that fails validation.
---

# Create a timeline

A timeline is one JSON file in `timelines/`. The file name is its URL. The build validates every file, and one
error fails the deploy. Your job is a file that is **valid**, **accurate** and **good to read**: the checks only
guarantee the first.

Read these before writing:
- `schema/README.md`: every field, the date format, and what the checks report.
- `schema/timeline.schema.json`: the source of truth when the README and your memory disagree.
- `timelines/italian-front-ww1.json` (history) and `timelines/street-fighter.json` (a series with yearly
  birthdays): the house style to match.

## 1. Pin down the brief

Settle these with the user before researching. Ask only what the request leaves open:

- **Subject and scope**: what is in and what is out (main games only, or spin-offs too? the whole war, or one front?).
- **Language** of the content, which sets `locale` (`en-GB`, `en-US`, `it`, `ja`…). The interface stays in English.
- **Story dates or release dates**: for fiction, are the events dated in the story's world or in ours? Don't mix
  the two in one timeline. Suggest two timelines instead.

## 2. Research the facts

Every date and claim must be verifiable. Use web search, prefer primary or reference sources (official sites,
Wikipedia, publisher pages), and put the best source in the event's `links`.

- **Write each date at the precision you are sure of.** Only the year → `"1992"`. Year and month → `"1992-04"`.
  Never invent a day to look precise: the site shows exactly what you write.
- When sources disagree (a release date by region, a battle's end date), pick one, say which in the
  `description` ("in Japanese arcades; consoles followed in 2009"), and tell the user.
- Keep a list of every fact you could not confirm. You will hand it over at the end.
- Don't invent quotes, numbers or people. A shorter description is better than a made-up one.

## 3. Shape it

- **Slug**: lowercase words joined by dashes, short and stable (`italian-front-ww1`, `zelda-series`). It is the
  URL, so don't rename it later.
- **Categories and subcategories**: categories group events but are not shown; their subcategories are what the
  reader filters by and the lanes of the axis view (see "Categories" in `schema/README.md`).
  - For plain kinds of events (battles / politics / command; main series / updates / spin-offs), make 2 to 5
    categories, each with one subcategory of the same id and label.
  - To split a category in visible parts (a team's JP / EU releases), give it several subcategories, and set
    `"hidden": true` on the ones the reader should turn on themselves.
  - Each event gets at most one `subcategory`. Use `categories` for other groups it belongs to.
  - Aim for 2 to 8 lanes. Give each subcategory a distinct, mid-to-dark colour (it defaults to its category's).
    Colours appear as small swatches next to their label, never as large fields.
  - Give every category a one-sentence `description` of what belongs to it: readers find it under "About the
    categories". Add a subcategory `description` only when it says something its category's doesn't.
- **Periods (3 to 7)**: named phases that together cover the whole timeline without gaps (eras, campaigns,
  console generations, seasons). Every event should fall inside one, otherwise the check warns. A period's
  `end` is included: `"1916"` to `"1916"` is the whole year.
  - Periods may overlap when the story has two independent rhythms (console generations and publishers, a war's
    years and its commanders). They are stacked in rows in the order of the array: list the main sequence first,
    then the second one. Keep each row free of gaps, or a later period slips into the hole. Use a second row
    only when it adds meaning: one row is easier to read.
  - Give each period a `description` of one or two sentences on what changes in it: it opens the period's
    section in the story, and is shown when the reader picks the band on the axis.
- **Events (about 8 to 40)**: one per moment that matters.
  - `importance: 3` is for the few turning points (about 1 in 6 events). They render as big headlines.
  - `importance: 1` is for minor beats. The default is 2.
  - Use `start` + `end` for things that last (battles, eras of production, tours) and `date` for moments.
  - `id`: a readable slug (`battle-of-caporetto`). It ends up in shared links.
  - `title`: what happened, in a few words, without the date.
  - `description`: one to three short paragraphs of plain text (`\n\n` between paragraphs) saying why it matters,
    not repeating the title. No markdown or HTML.
  - Use `place` with `lat`/`lng` when the location matters (battles, venues).
- **Yearly** (optional): birthdays, anniversaries, holidays, as `"--MM-DD"`, with `since` for the debut year.
  Only official or well-sourced ones.
- **Accent**: the timeline's colour, the cloth of its spine. Pick a mid-to-dark tone that fits the subject
  (`#3d6b4f` field green, `#b02e26` arcade red, `#2d4a7a` navy). The spine's lettering must stay readable, and the
  check warns when the accent is too light or too mid-grey. Avoid near-black and near-white.
- **Description**: two short paragraphs introducing the subject and what this timeline covers.

### Fictional calendars

The axis needs numbers. Map the story's calendar to years (22 BBY → `"-22"`, Third Age 3019 → `"3019"`) and show
the story's own wording with `dateLabel` (`"22 BBY"`). Use the same mapping for every event, and say what it is in
the timeline's `description`.

## 4. Write the file

Start from [template.json](template.json). Keep `"$schema": "../schema/timeline.schema.json"` as the first key
so editors autocomplete and flag errors. Order events by date to make the file easier to review (the site sorts
them anyway). Use straight JSON with no comments, and put any notes of your own in `x-` fields (for example
`"x-sources"`).

## 5. Validate and look at it

```sh
npm run check:timelines        # must end with 0 error(s); aim for 0 warning(s)
npm run dev                    # open http://localhost:5173/timeline/<slug>/ and /axis
```

- Fix every error, and every warning unless the user accepts it.
- In the browser, check that the spine lettering is readable, period openers fall where you expect, and no
  important event is hidden in a crowded lane of the axis view.
- If a schema change seems necessary, stop and ask: it means `npm run gen` and a code review, not a timeline edit.

## 6. Hand over

Tell the user:
- the file path and URL (`/timeline/<slug>/`);
- the counts (events, periods, categories and subcategories, yearly dates);
- **the facts you could not fully verify**, each with the value you chose and why;
- that it is committed on a branch and not pushed. Follow the repository's rules: never push without explicit
  confirmation.

## Fixing an existing timeline

Run `npm run check:timelines`. Each message names its JSON path (`events[3].end: "1916" is before the start
"1917"`). Fix the data, not the schema. Keep existing `id`s and the file name: they are in links people have shared.
