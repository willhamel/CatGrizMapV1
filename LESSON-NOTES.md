# Notes for the lessons repo (applied in chunk 9)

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
