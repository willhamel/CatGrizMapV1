# CatGrizMapV1 plan

An AI-built version of the Cat-Griz hometown map, made so Will has a working link for the Silver Bulletin
application (due **5 p.m. ET, Friday 2026-12-18**). Will keeps learning TypeScript by hand in the lessons repo,
`C:\Users\willh\repos\CatGrizFootballPlayersMap`. The posting asks applicants to disclose AI use, so this repo
says plainly which parts AI wrote and which Will wrote.

This plan was written on 2026-12-16 at the end of a long planning session. Every decision below is Will's
unless it says "proposal".

## How to use this plan

- **One chunk per fresh session**, in the order below, on the model and effort in the chunk table.
- **Start of a chunk:** read this file and the Progress section at the bottom, then break the chunk into steps.
- **End of a chunk:** `npm run check` and `npm test` pass; update Progress; add a line to `LESSON-NOTES.md`
  for anything the lessons should change; ask Will before committing.
- **Never** push, make a repo public, enable Pages or download a file without Will's OK in chat.
- **Never** edit the lessons repo's `src/` (Will writes that) or its `learn/` files (that's chunk 9).
- **Save usage:** no subagents; read pages as text; take screenshots only for the phone-layout checks.
- Will uses he/him.

## Conventions (copy into this repo's CLAUDE.md in chunk 1)

- TypeScript strict, no framework, D3, Vite, Vitest; Python (pandas) for the data step.
- `verbatimModuleSyntax` is on: type-only imports use `import type`.
- **Allman braces** in all code: the opening `{` goes on its own line.
- Tests sit next to the code they test as `*.test.ts`.
- Data accuracy comes before features. Every player keeps a `sourceUrl`.
- Phone-friendly from the start. Check every UI chunk at 375 px wide and at desktop width.
- Will writes the words on the page (title, intro, notes) and the README's AI-use note. Leave clearly marked
  placeholders (`TODO(Will): ...`) for those; Claude only checks their facts.

## Inputs

| What | Where |
|---|---|
| Starter config and Will's code | Lessons repo: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `public/favicon.svg`, `src/style.css`, `src/data/types.ts`, `src/data/player-utils.ts`, `src/data/parse.ts` and their tests |
| Lesson order | Lessons repo: `learn/ROADMAP.md` |
| Player data (872 rows, 2023-2026) | `C:\Users\willh\repos\CatGrizFootballPlayersData\players_2023_2026_high_schools_final.csv` |
| Award sources and roster counts | `C:\Users\willh\repos\CatGrizFootballPlayersData\player_workbook_plan_2023_2026.md` |
| Players left out on purpose | `...\CatGrizFootballPlayersData\outputs\01a280b5-c3fc-7b71-a32e-297d89703176\roster_exceptions_2023_2026.csv` (Marcus Evans, UM 2024) |
| Data fixes Will approved | Sheet "Cat-Griz player data: problems to decide", https://claude.ai/artifact/UQ5n6EojaG7MjV8MNY9Taj (summarized below) |

The data folder is not a git repo: copy the CSV into this repo as `data/raw/players_2023_2026.csv`.

## The data

### Player record (`public/players.json`)

One record per player per season. Fields as in the lessons' `Player` type, with two changes:
- `highSchool: string | null` (new; CSV header `high school`)
- `state: string | null` (was `string`; null for Dakar and Melbourne)

`lat`/`lon` are `number | null`; `allConference` is optional (`"1st team" | "2nd team" | "honorable mention"`).
Coordinates came from OpenStreetMap Nominatim.

### One player across seasons

The same `name` at the same `school` is one player (the `id` contains the year, so it can't link seasons).
In this data a player's hometown, state and high school never change between seasons; the data step must
check that and fail loudly if it ever doesn't. Kade Cutler (MSU 2023, then UM 2024-26) counts once for each
school.

### Fixes the data step applies (all approved by Will)

Apply in the Python step, keep the raw CSV unchanged, and log every change to `data/reports/changes.csv`.
1. High school names: drop a trailing `" HS"` (143 names change). Exceptions:
   `Del Oro High School` -> `Del Oro`; `Central Union)` -> `Central Union`; `Simi Valley HS (CA)` -> `Simi Valley`;
   `IMG Academy (Fla.)` -> `IMG Academy`; `Lone Peak/IMG Academy (Florida)` -> `Lone Peak/IMG Academy`;
   `Saco/Malta played FB at Malta` -> `Saco/Malta`; `Elanor Roosevelt HS` -> `Eleanor Roosevelt`;
   `Monomonie Falls` -> `Menomonee Falls` (Julius Davis; Will, after chunk 3).
   Keep `Melstone/Roundup`. Re-read the Sheet's "Your name" column in case Will has overridden any names since.
2. Hometown `Coeur d’Alene` (curly apostrophe, 2 rows) -> `Coeur d'Alene`.
3. Blank `state` -> `null` (Adama Fall, Dakar; Everett O'Donnell, Melbourne; both UM 2026).
4. Keep Marcus Evans out: the official online roster decides who's on the map.
5. Cross-check every town against the Census Gazetteer places file and write towns more than 10 km apart to
   `data/reports/geocode_check.csv` **for Will to review**. Don't change coordinates on your own.

### Position groups (filter by group; keep the raw code in the data)

| Group | Codes |
|---|---|
| QB | QB |
| RB | RB, FB |
| WR | WR |
| TE | TE, TE/FB |
| OL | OL, OT, OG, C/OG, C, OG/C, OT/OG |
| DL | DL, DE, DT |
| LB | LB |
| DB | DB, S, CB, S/N |
| Specialists | K, KP, LS, P, K/P, P/K, PK, P/KO |
| Athlete | ATH |

The data step fails on any code not in this table.

## How the map works (Will's decisions)

1. **Map:** a US map (D3, us-atlas, `geoAlbersUsa`) in a clean news-graphic style.
2. **Dots:** one dot per town per school, in school colors (maroon for Montana, blue for Montana State).
   When both schools have players from a town, nudge the dots apart (Griz left, Cats right).
3. **Dot size** grows with the number of players (each player counted once). The size scale is set once from all
   the data, with a maximum radius and a small legend, so a size always means the same count. Changed 2026-12-17:
   dots grow more slowly, so crowded Montana is easier to tap (chunk 7b).
4. **Tap, never hover.** Each dot's tap area is bigger than the dot itself.
5. **Dropdown filters**, each allowing several choices, defaulting to all: school, position group, state,
   all-conference level. Year is a from-to range (two dropdowns). No high-school dropdown. Changed 2026-12-17:
   a town dropdown, narrowed by the state filter, and an "All" choice at the top of each dropdown (chunk 7b).
6. **Filtering logic:** filter the season rows, then count each player once. A player shows if any of their
   seasons in the chosen years matches every other filter.
7. **State filter:** picking states zooms the map to fit them all and hides players from other states. States are
   picked only by dropdown, never by tapping the map.
8. **Tap panel:** at the bottom of the screen on phones, beside the map on wider screens. Tapping either school's
   dot shows the whole town in a Griz section and a Cats section. Inside each section, players are grouped by
   high school, and each group lists only names, alphabetically by **first** name. It respects the filters.
9. **Outside the US:** players with no coordinates (Dakar, Melbourne) or outside the US map (North Vancouver BC,
   Montreal QC) are listed below the map. Proposal (check with Will in chunk 4): the state dropdown lists US
   states plus "Outside the US".
10. **Sources section** on the page: the 8 roster pages, the 4 Big Sky all-conference releases (URLs in the
    workbook plan), "Coordinates © OpenStreetMap contributors", and the Census Gazetteer check.
11. Size by players only: no games played or started in V1.

## Build order and chunks

V1 follows the lessons' order, with two changes Will approved: the Python data step moves to just before
"Load the data", and phone work moves earlier (layout in Lesson 6, taps in Lessons 7-8).

| # | Chunk (lesson) | Model | Effort |
|---|---|---|---|
| 0 | This plan | Opus 5.5 | done |
| 1 | Setup + types + parsing (0-2) | Sonnet 5.5 | medium |
| 2 | Filters + grouping (3-4) | Opus 5.5 | high |
| 3 | Python data step (was 10) | Opus 5.5 | high |
| 4 | Load + controls (5-6) | Sonnet 5.5 | medium |
| 5 | Map + dots (7-8) | Sonnet 5.5 | high |
| 6 | Tap panel + readability (9) | Sonnet 5.5 | medium |
| 7 | Ship (11) | Sonnet 5.5 | medium |
| 7b | Dot size, "All" choices, town dropdown (added 2026-12-17) | Opus 5.5 | high |
| 8 | Accuracy audit | Opus 5.5 | high |
| 9 | Lesson updates, after Friday | Opus 5.5 | high |

Opus where a mistake would be silent (a wrong count or a misapplied fix looks fine); Sonnet where a mistake
shows up on the page or in a failing test. Don't use low effort. Fable 5.2 only if Opus gets stuck.

### Chunk 1: setup + types + parsing (Sonnet 5.5, medium)
- Create `C:\Users\willh\repos\CatGrizMapV1` as a git repo (don't create the GitHub repo yet), copy the starter
  config, and write a non-tutor `CLAUDE.md` with the conventions above.
- **First commit:** Will's lesson files copied unchanged (types, player-utils, parse and their tests), with a
  message saying they're Will's hand-written code. The README will link to this commit.
- Then the AI changes: `highSchool: string | null`, `state: string | null` (and `playerLabel` without a state),
  finish `parsePlayers` (Lesson 2 Task 3 spec: `{ players, errors }`, errors start `row <index>:`), tests.
- Done when: check and tests pass; `parse.ts` still has no `any` or `as`.

### Chunk 2: filters + grouping (Opus 5.5, high)
- `src/data/positions.ts`: the position-group lookup (`Record`).
- `src/data/filters.ts`: a `Filters` type (sets for school, position group, state, honor level, plus year from/to;
  empty set means all) and a pure function that applies decision 6.
- `src/data/group.ts`: count unique players per town per school for the dots; build the tap panel's data
  (schools, then high schools, then names sorted by first name).
- Tests: counting once across seasons, Kade Cutler, any-season matching, several choices per filter, empty sets,
  sorting, a town with several high schools (Billings).

### Chunk 3: Python data step (Opus 5.5, high)
- Python 3.13 is installed but not on this app's PATH: fix that first (see the lessons repo's first session).
- `scripts/build_players.py` with a venv and `requirements.txt` (pandas). Reads `data/raw/`, applies the fixes,
  validates every rule from `parse.ts` plus the position table and the one-player invariant, writes
  `public/players.json`, `data/reports/changes.csv` and `data/reports/geocode_check.csv`.
- The Census Gazetteer download needs Will's OK (say the file name, source and size first).
- Done when: the script runs with no errors, `parsePlayers` reads the JSON with zero errors (add a test), and
  Will has seen the geocode report.

### Chunk 4: load + controls (Sonnet 5.5, medium)
- `src/data/load.ts`: fetch `players.json`, run `parsePlayers`, show a readable error if loading fails.
- `src/ui/controls.ts`: multi-choice dropdowns that work by touch and keyboard, the year range, app state and
  one `render()`. Phone layout: filters collapse above a full-width map.

### Chunk 5: map + dots (Sonnet 5.5, high)
- `npm install d3 topojson-client us-atlas` plus types. `src/map/basemap.ts` (fit to the US or to the picked
  states) and `src/map/dots.ts` (data join, fixed `scaleSqrt`, maximum radius, offsets, larger tap areas,
  legend). The outside-the-US list. Check at 375 px and desktop.

### Chunk 6: tap panel + readability (Sonnet 5.5, medium)
- `src/map/panel.ts`: decision 8. Close button and Escape; dots reachable by keyboard; readable contrast.

### Chunk 7: ship (Sonnet 5.5, medium)
- GitHub Actions: check, test, build, deploy to GitHub Pages. With Will's OK: create the public GitHub repo,
  push, enable Pages.
- The Sources section, and a README outline with `TODO(Will)` placeholders: what it is, which parts Will wrote
  (link the first commit) and which AI wrote, how AI was used, data sources, and what it adds compared with the
  Sports Pipeline Atlas (both teams on one map, all-conference filter, state zoom, sourced data).

### Chunk 7b: dot size, "All" choices, town dropdown (Opus 5.5, high)
Will's ideas after seeing chunk 7 (2026-12-17). Opus because the town filter changes the counts. Do it before
chunk 8, so the audit covers the new filter. The site is live, and every push to main redeploys it, so pushing
7b needs Will's OK.
1. **Dots grow more slowly** (decision 3). Montana is crowded: 240 of 295 dots are 1-player towns, and the
   biggest are Bozeman Cats (21) and Missoula Griz (20) at 26 px. Proposal: a smallest radius plus a gentler
   curve in `dotRadius` (`src/map/place.ts`), such as 5 px for 1 player up to 16 px for 21 on desktop, and
   smaller on phones. The legend uses the same function, so it stays right. Will picks the numbers by looking at
   the map; update `place.test.ts`.
2. **"All" at the top of each dropdown** (`src/ui/multiselect.ts`). Ticking "All" clears that dropdown's choices
   only; it shows as ticked whenever nothing else is, and unticks when a choice is picked. Will named Position,
   State and All-conference; ask whether School gets it too (it's the same code). Works by touch and keyboard.
3. **Town dropdown** (decision 5, changed). One choice per town (`townKey`: hometown + state), allowing several,
   defaulting to all. Order: by state, the same order as the state dropdown (by name, so Alaska first), then
   towns A to Z, with a heading per state; outside-the-US towns last. When states are picked, it lists only
   their towns, and picked towns whose state is no longer picked are dropped from the filter, so no hidden filter
   stays on. Add `towns` to `Filters` (`src/data/filters.ts`) and the option list to `src/ui/options.ts`, with
   tests: town matching, ordering, the state narrowing, dropping stale choices, and "Reset filters". Picking a
   town filters only; it doesn't zoom or open the tap panel.
- Not in 7b: Will's idea of zooming the map by hand (states get bigger, dots keep their size). Possible after
  chunk 8 if time allows. Risks: one-finger drag can trap phone users on the map, the mouse wheel takes over page
  scrolling, taps must still work, and pinch needs a check on Will's own phone. Cheaper version: +/− and Reset
  buttons with mouse drag only.
- Done when: check and tests pass; checked at 375 px and desktop; `LESSON-NOTES.md` has a line for each change
  (dot size in Lesson 7, "All" in Lesson 6, town filter in Lessons 3, 4 and 6).

### Chunk 8: accuracy audit (Opus 5.5, high, fresh session)
- Recount from the raw CSV plus the fixes and compare with `players.json` and what the page shows for a few
  filter settings. Spot-check about 10 players against the official rosters and the all-conference picks against
  the Big Sky releases. Sanity check: NBC Montana counted 49 Montanans on the 2026 Bobcats and 30 on the Griz.
- Include the town filter (added in 7b) in the filter settings: one town with both schools (Billings, MT), a state
  plus some of its towns, a town outside the US (Dakar), and Concord, CA against Concord, NC (the only town name in
  two states) to check they stay apart. Also check that unpicking a state drops its picked
  towns from the filter and that "Reset filters" clears them.
- Report the findings; fix only with Will's OK.

### Chunk 9: lesson updates, after Friday (Opus 5.5, high)
In the lessons repo, apply `LESSON-NOTES.md`: reorder `learn/ROADMAP.md` (data step before Load; phone layout in
Lesson 6; taps in 7-8; Lesson 9 becomes the tap panel), add `highSchool` and nullable `state` to Lesson 1's data
section, and add Lesson 2 **Task 4** (Will adds `highSchool` to his own code) with tests Claude writes. Update
`learn/PROGRESS.md` and `learn/AI-LOG.md`. Don't touch Will's `src/` code. Full Lesson 3-11 files are still
written one at a time when Will reaches each (Will chose this).

## Will's own to-dos

- Write the page's title, intro and notes, and the README's AI-use note.
- Make the lessons repo public and link it in the application.
- Send the application by 5 p.m. ET Friday.

## Progress

- [x] Chunk 0: plan (2026-12-16)
- [x] Chunk 1 (2026-12-16): commit 1 = Will's files unchanged; AI changes in commit 2 (f4ecaff). check + 29 tests pass.
- [x] Chunk 2 (2026-12-16): `positions.ts`, `filters.ts`, `group.ts` (+ `test-helpers.ts`); check + 71 tests pass.
  The state filter is a `Set<string | null>` (null = no state), so chunk 4 can build "Outside the US" from it.
  A town with no players from one school has no section in the tap panel.
- [x] Chunk 3 (2026-12-16): `scripts/build_players.py` (venv via `py -3.13`; see CLAUDE.md), raw CSV, roster
  exceptions and the 2026 Gazetteer places file copied into `data/raw/`. 872 rows, 450 players; 265 changes logged
  (261 high-school names = the plan's 143 school/state pairs, 2 apostrophes, 2 null states). All parse.ts rules,
  positions, one-player rule, one set of coordinates per town and the 8 roster counts checked. `players-json.test.ts`:
  zero parse errors; check + 75 tests pass. Geocode report: 238 of 258 towns within 10 km; 10 big cities farther
  (Census point is the middle of the city's land, not downtown), 6 not Census places, 4 outside the US.
  Will reviewed `data/reports/geocode_check.csv` (2026-12-16): all 16 flagged US towns look right; no changes.
  High schools far from the hometown are noted in `data/location_exceptions.csv`: Julius Davis's school corrected to
  Menomonee Falls (now 268 changes); Marqui Johnson (Saguaro) and BJ Phillips (Cajon) kept as is for now.
- [x] Chunk 4 (2026-12-16): `load.ts` (fails the whole load on any bad row), `ui/options.ts`, `ui/multiselect.ts` (native
  checkboxes in `<details>`), `ui/controls.ts` (app state = Filters, one `render()`; it shows a player/town count until
  chunk 5 adds the map). "Outside the US" = null, BC and QC; shows 4 mapped players (the 2 with no coordinates are not
  counted). Phone: filters start collapsed. Checked at 375 px; desktop checked in a narrow pane only. Decision 9 ("Outside the US") approved by Will (2026-12-16).
- [x] Chunk 5 (2026-12-16): `npm install d3 topojson-client us-atlas` + types. `data/states.ts` (state names, shared with
  `ui/options.ts`), `map/basemap.ts` (geoAlbersUsa; fits the US or the picked states; redraws on width change),
  `map/place.ts` (pure: radius, side-by-side offsets, US/not-on-map split, outside list, legend sizes; tested),
  `map/dots.ts` (data join keyed by town + school; tap circle at least 44 px across on touch; legend),
  `map/outside-list.ts`. Size scale: area proportional to count, top fixed at the biggest dot in all the data (21);
  max radius 26 px, or 18 px at 640 px wide or less. Canadian towns have coordinates that land inside the projection,
  so "not on the map" is decided by state, not by projection: Dakar, Melbourne, Montreal and North Vancouver are
  listed below the map (4 players). A tap only highlights the town (`selectedTown` in the app state); chunk 6 adds
  the panel. Phone: page padding drops and the map runs edge to edge. Checked at 375 px and desktop; check + 103 tests
  + build pass. `.claude/launch.json` added for the dev-server preview.
- [x] Chunk 6 (2026-12-16): `map/panel.ts` (wording in small pure functions, tested in `panel.test.ts`; elements built by
  `createPanel`). Either school's dot opens the whole town: Griz section, Cats section, high schools A to Z, names by first
  name, a missing high school shown as "High school not listed". It follows the filters and closes by itself if no player of
  the town matches any more. Close button and Escape (Escape inside an open filter dropdown only closes the dropdown); focus
  moves to the panel's heading on a tap and back to the town's dot on close. Dots are `role="button"` with `tabindex="0"`;
  Enter and Space tap; a blue ring shows keyboard focus. Layout: wide screens (over 860 px) get a fixed 17 rem column beside
  the map that always shows a hint when nothing is tapped, so the map never resizes; at 860 px or less it is a bottom sheet
  (max 45% of the screen, scrolls) shown only while a town is open. Page max width went from 960 to 1200 px so the map stays
  wide beside the panel. Text contrast checked: Griz maroon 10.2:1, Cats blue 6.1:1, grey text 9.7:1 or more. Checked at
  375 px and 1024 px; check + 109 tests + build pass. Crowded areas (Billings and its neighbours) have overlapping dots, so a
  tap can open a neighbouring town; the panel title always says which town opened.
- [x] Chunk 7 (2026-12-16; shipped 2026-12-17): live at https://willhamel.github.io/CatGrizMapV1/ from the public repo
  https://github.com/willhamel/CatGrizMapV1 (created, pushed and Pages turned on with Will's OK; first deploy run passed;
  live page loads 450 players, 291 dots, no console errors). Will kept his Gmail address in the commits. `.github/workflows/deploy.yml` (npm ci, check, `vitest run`, build,
  then deploy to Pages on pushes to main only), `base: "./"` in `vite.config.ts` so the build works under any Pages
  address, `ui/sources.ts` (8 roster pages, 4 Big Sky releases, OpenStreetMap, Census Gazetteer; `sources.test.ts` checks
  the roster list against every `sourceUrl` in players.json; all 4 Big Sky links answered 200), `README.md` outline with
  `TODO(Will)` placeholders (the first-commit link is 6b508ee). Checked at 375 px (no sideways scroll); check + 112 tests
  + build pass. README links assume the repo name `willhamel/CatGrizMapV1`.
- [x] Chunk 7b (2026-12-17; pushed and live 2026-12-17, commit 9f81b6a): dots run from 5 px (1 player) to 16 px (21) on desktop and 4 to 11 px on
  phones, square-root curve between (`dotRadius` takes `{ min, max }`; `dotSizeFor` in `map/dots.ts`). Every dropdown,
  School included, has an "All" row (ticked when nothing else is; can't be unticked on its own). Town dropdown:
  `Filters.towns` (townKeys), `townOptions` and `keepOffered` in `ui/options.ts`; 258 towns, states by name (Alaska
  first), towns A to Z, sticky state headings, outside the US last (labels carry BC/QC). A state change swaps the
  town list and drops stale towns in the same update. The result line now says "1 player" / "1 mapped town".
  Checked at 375 px (no sideways scroll) and 1280 px; check + 127 tests + build pass; deploy run passed.
  Open (not blocking chunk 8): Will to look at the dot sizes on the live site and say if School keeps its "All" row.
- [x] Chunk 8 (2026-12-17): audit done, **no errors found**; report in `data/reports/audit.md`. `scripts/audit_players.py`
  (plain csv, fixes retyped from this plan) matches every field of all 872 rows in players.json; 2026 Montanans 49 Cats
  and 30 Griz, as NBC Montana said. 16 filter settings (town filter included) show the same result line on the page as the
  recount; Concord CA and NC stay apart; unpicking a state drops its towns; Reset clears towns. 5 live roster pages match
  the data's counts; 16 players spot-checked, all match. Every Griz and Cats pick in the 4 Big Sky releases matches.
  Unpicking the last state (back to "All") keeps picked towns (visible in the Town summary): Will chose to keep it as is.
- [x] Chunk 9 (2026-12-17, before Friday at Will's request): lessons repo `learn/` updated, `src/` untouched.
  `ROADMAP.md` keeps the lesson numbers but lists them in the new order (0-4, 10, 5-9, 11), Lesson 9 is now the tap
  panel, and a "Notes for writing Lessons 3 to 11" section holds the rest of `LESSON-NOTES.md`. Lesson 1's data
  section has `highSchool` and the nullable `state`. Lesson 2 Task 4: Will adds both to `types.ts`, `playerLabel`
  and `parse.ts`; its tests wait in `learn/lessons/02-dont-trust-the-data/task-4/` as full replacements for his
  `parse.test.ts` and `player-utils.test.ts` (Allman braces, `result.value` to match his `ParseResult<T>`). Checked in
  a scratch copy: 33 of 33 pass against V1's code; against Will's code plus V1's `parsePlayers`, `tsc` fails and the
  7 new tests fail. A comment in the lesson points Claude at V1's `parseNullableString` as the hint reference.
  The old Task 4 ("run the tests") became the last bullet of Task 3. `PROGRESS.md` and `AI-LOG.md` updated. The
  lessons repo changes are left uncommitted for Will (it already had his uncommitted `CLAUDE.md` and `AI-LOG.md`
  edits).
