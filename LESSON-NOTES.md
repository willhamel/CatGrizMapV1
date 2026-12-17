# Notes for the lessons repo (applied in chunk 9)

- Lesson 1 data section: add `highSchool: string | null` and make `state` `string | null` (null for Dakar and
  Melbourne). `playerLabel` leaves the state out when it is null.
- Lesson 2: add a Task 4 where Will adds `highSchool` and the nullable `state` to his own `parse.ts`, using
  `parseNullableString` from `CatGrizMapV1` as the reference. Tests: see `src/data/parse.test.ts` here.
- Lesson 2 spec for `parsePlayers` (Task 3) is implemented in V1 with `forEach` and an index; Will's own version
  may differ.
