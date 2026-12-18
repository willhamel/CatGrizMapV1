# Notes for the lessons repo

Applied in chunk 9 (2026-12-17): the Lesson 1 and 2 items went into those lesson files, and the rest went into
`learn/ROADMAP.md` ("Notes for writing Lessons 3 to 11"). Later notes go into the lessons repo
the same way. New notes go at the end.

- Lesson 1 data section: add `highSchool: string | null` and make `state` `string | null` (null for Dakar and
  Melbourne). `playerLabel` leaves the state out when it is null.
- Lesson 2: add a Task 4 where Will adds `highSchool` and the nullable `state` to his own `parse.ts`, using
  `parseNullableString` from `CatGrizMapV1` as the reference. Tests: see `src/data/parse.test.ts` here.
- Lesson 2 spec for `parsePlayers` (Task 3) is implemented in V1 with `forEach` and an index; Will's own version
  may differ.
- Lesson 3 (filters): one season row must match every filter at once; a player shows if any season does
  (PLAN.md decision 6). Empty set = all. The state set holds `string | null` so players with no state can be picked.
  Filter by position *group* (`src/data/positions.ts`), keeping the raw code on the player.
- Lesson 4 (group): a player is `school + name` (the id has the year in it); a town is `hometown + state`.
  Count unique players, not rows: Kade Cutler counts once for MSU and once for UM. Good test cases are in
  `src/data/group.test.ts` here.
- Lesson 10 (data pipeline) now comes before Lesson 5. V1's `scripts/build_players.py` is the reference: fixes are
  logged row by row to a changes CSV, validation collects every problem before failing, and the Gazetteer check
  only reports (big cities and city-counties like Butte-Silver Bow sit 12-33 km from their Census point, so the
  10 km rule flags them; Honolulu, Kamuela, Kona and Valencia need aliases). On this machine run Python with
  `py -3.13` or a venv: plain `python` is the Microsoft Store stub.
- Lessons 7-8 (map, dots): size the dots with area proportional to the count and fix the top of the scale from
  *all* the data, not the filtered rows, so a size never changes meaning (`src/map/place.ts`, `dotRadius`). Draw
  with one SVG unit = one pixel (set the `viewBox` from the measured width) so tap areas are real pixel sizes.
  The geoAlbersUsa box also covers southern Canada, so Canadian towns would draw as dots; V1 decides "on the map"
  by state. `us-atlas/states-10m.json` includes territories; filter to the 50 states and DC.
- Lesson 9 (tap panel): keep the wording in pure functions (`townTitle`, `sectionHeading`, `highSchoolHeading` in
  `src/map/panel.ts`) so tests need no DOM. A dot is a `<g role="button" tabindex="0">` with an Enter/Space handler.
  Give the panel a fixed column on wide screens (a hint when empty) so the map never changes size when it opens; on
  narrow screens use a fixed bottom sheet. Move focus into the panel on open and back to the dot on close, and have
  Escape ignore keys meant for an open dropdown.
- Lesson 11 (ship): set `base: "./"` in `vite.config.ts` so the built site works under a Pages sub-address; keep
  `import.meta.env.BASE_URL` in the `fetch` path for `players.json` and don't start paths with `/`. The Actions
  workflow has a build job (check, tests, build, upload) and a deploy job that skips pull requests. A test can
  check the Sources list against the data (`src/ui/sources.test.ts`).
- Lesson 3 (filters), added in V1 chunk 7b: a `towns` set in `Filters`, keyed by `townKey` (hometown + state, so
  Helena MT and Helena AL stay apart). Test that it combines with the other filters (`src/data/filters.test.ts`).
- Lesson 4 (group), chunk 7b: the town filter reuses `townKey` from `group.ts`, so the filter and the dots can never
  disagree about what a town is.
- Lesson 6 (controls), chunk 7b: an "All" row at the top of each dropdown, ticked whenever nothing else is; ticking
  it clears that dropdown, and unticking it with nothing else picked is refused (nothing picked already means all).
  The town dropdown lists only the picked states' towns under a heading per state (sticky while the list scrolls),
  and a state change drops picked towns from states no longer picked (`keepOffered` in `src/ui/options.ts`), so no
  hidden filter stays on. Put the state and town changes in one `update` so the page renders once.
- Lesson 7 (dots), chunk 7b: a smallest radius plus a square-root curve (`dotRadius(count, maxCount, { min, max })`
  in `src/map/place.ts`: 5 to 16 px on desktop, 4 to 11 px on phones) instead of area proportional to the count:
  240 of 295 dots are 1-player towns, and big dots buried crowded Montana. The legend uses the same function.
- Lesson 10 (data step), V1 chunk 8: a second, independent recount (`scripts/audit_players.py`: plain `csv`, the fixes
  typed again from the plan) caught nothing in V1 but is cheap. Compare every field, then work out the page's result
  line for a few filter settings and check the page shows the same.
