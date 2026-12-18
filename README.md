# Cat-Griz Hometown Map

<!-- TODO(Will): one or two sentences in your own words: what this is and who it is for. -->

Live page: https://willhamel.github.io/CatGrizMapV1/ (works once GitHub Pages is on)

A map of where University of Montana (Griz) and Montana State (Cats) football players come from, 2023 to 2026.
One dot per town per school, sized by the number of players. Filter by school, position group, state,
all-conference level and years. Tap a dot to see the players from that town.

## Who wrote what

<!-- TODO(Will): say in your own words how this split came about and why you did it this way. The facts below
     are what the git history and files show; edit or cut them as you like. -->

**Will wrote by hand** (learning TypeScript in a separate lessons repo): the starting types, helpers and parsing
code, copied here unchanged in the first commit:
[6b508ee](https://github.com/willhamel/CatGrizMapV1/commit/6b508ee). Those files are `src/data/types.ts`,
`src/data/player-utils.ts` and `src/data/parse.ts`, with their tests.

**AI wrote** (Claude, in the commits titled "AI changes: ..."): everything after that first commit. That is the
changes to the types and parser (`highSchool`, a state that can be empty), position groups, filters and
grouping, the Python data step, loading and the filter controls, the map and dots, the tap panel, the Sources
section and the deploy workflow. Will chose the design (see `PLAN.md`) and approved each data fix.

**Not written by either of us as code:** the data. The rosters are the schools' official pages; see Sources
on the page.

## How AI was used

<!-- TODO(Will): your AI-use note for the application. Suggested points to cover, in your words:
     - which tool and model(s) wrote the code, and that you directed it with `PLAN.md`;
     - what you checked yourself (the data fixes, the geocode report, the page on a phone);
     - what you did not hand to AI (the words on the page, this note, the lessons repo's code);
     - that a separate accuracy audit is planned, and its result once it is done. -->

## Data

- **Players:** the official online rosters of both schools for 2023 to 2026 (8 pages, linked on the page).
  A player is on the map only if the official roster lists them.
- **All-conference honors:** the four Big Sky Conference releases (linked on the page).
- **Coordinates:** from OpenStreetMap Nominatim, © OpenStreetMap contributors. Every town was checked against
  the U.S. Census Gazetteer places file; the towns that did not match are in `data/reports/geocode_check.csv`,
  and Will reviewed each one.
- **Fixes:** the raw CSV (`data/raw/`) is never changed. `scripts/build_players.py` applies a short list of fixes
  (high school names, one apostrophe, two blank states) and logs every changed value to
  `data/reports/changes.csv`.
- Every player record keeps the roster page it came from (`sourceUrl`).

## What it adds compared with the Sports Pipeline Atlas

<!-- TODO(Will): check these against the Atlas yourself and rewrite in your words before you claim them. -->

- Both teams on one map.
- An all-conference filter.
- Picking states zooms the map to them.
- Every player's data is sourced and each fix is logged.

## Run it yourself

```
npm install
npm run dev      # the page, at http://localhost:5173
npm run check    # type-check
npx vitest run   # tests
npm run build    # check, then build into dist/
```

To rebuild the data (needs the Python venv described in `CLAUDE.md`):

```
.venv/Scripts/python.exe scripts/build_players.py
```
