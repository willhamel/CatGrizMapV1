# Accuracy audit (chunk 8, 2026-12-17)

Claude (Opus 5.5) ran this audit. Result: **no errors found** in the data or on the page. Nothing was changed.

## 1. Recount from the raw CSV

`scripts/audit_players.py` re-reads `data/raw/players_2023_2026.csv` with plain `csv` (not the build script's
pandas code), applies the fixes again from PLAN.md, and compares every field of every row with
`public/players.json`.

- 872 rows in both, same ids, **no field differs**.
- Season rows: UM 110 / 113 / 107 / 110 and MSU 109 / 109 / 105 / 109 (2023 to 2026). 450 players, 258 towns.
- Every position code is in the group table; every player keeps one hometown, state and high school across
  seasons; every town has one set of coordinates. Kade Cutler is the only name at both schools.
- **NBC Montana check:** Montanans on the 2026 rosters are 49 Bobcats and 30 Griz, the same as NBC Montana's count.

## 2. What the page shows

Each setting was picked in the dropdowns on the local dev site, and the result line was compared with the
recount's own filter code. All 16 match.

| Setting | Page and recount |
|---|---|
| No filters | 450 players from 254 mapped towns; 4 listed below the map |
| Montana (Griz) | 249 players, 168 mapped towns; 3 listed below |
| Montana State, 2026 only | 109 players, 68 towns |
| QB, 2024 to 2025 | 15 players, 15 towns |
| Montana (state) | 153 players, 39 towns |
| Montana (state), 2026 only | 79 players (30 Griz, 49 Cats), 25 towns |
| All-conference 1st team | 45 players, 32 towns; 1 listed below |
| WA + OR, DL + LB | 20 players, 17 towns |
| Town Billings, MT | 19 players (7 Griz, 12 Cats), 1 town |
| Billings, MT + Montana State | 12 players |
| Montana + towns Billings, Butte, Kalispell | 32 players, 3 towns |
| Outside the US | 4 players, all listed below the map |
| Town Dakar | 1 player (Adama Fall), listed below the map |
| Concord, CA | 2 players (Bryant Meredith, Cats; Jayden Nicholas, Griz) |
| Concord, NC | 1 player (Prince Ford, Griz) |
| Both Concords | 3 players, 2 towns: they stay apart |

- **Billings tap panel:** the same 7 Griz and 12 Cats, under the right high schools (Central, Senior, Skyview, West).
- **Unpicking a state drops its towns:** with Montana + Washington and the towns Billings + Yakima picked,
  unpicking Washington removed Yakima from the Town list and from the filter (19 players, Billings only). Picking
  Washington again did not bring Yakima back.
- **Reset filters** cleared every dropdown, including towns, and went back to 450 players.

## 3. Players against the official rosters

The roster pages for UM 2024 and 2026 and MSU 2023, 2024 and 2025 have the same number of players as the data
(113, 110, 109, 109 and 105). These 16 players match on position, hometown, state and high school: Adama Fall,
Everett O'Donnell, Kade Cutler (on 3 rosters), Wyatt Sandford, Prince Ford, Keelan White, Junior Bergen, Rohan Jones,
Tommy Mellott, Julius Davis, Marqui Johnson, Bryant Meredith, Justin Lamson, Aaron Richards, Sean Chambers and
Rush Reimer. Marcus Evans is not on the UM 2024 roster, as expected.

Where the rosters misspell a town, the data has the right spelling: "Phillipsburg" (Kade Cutler; the town is
Philipsburg, MT) and "Menomonie Falls" (Julius Davis; Menomonee Falls, WI).

## 4. All-conference picks against the Big Sky releases

Every Griz and Cats pick in the 4 releases (2023 to 2026) matches the data: the same players at the same level,
with none missing and none extra. A player named to more than one team in a season keeps his highest level
(Junior Bergen 2024: 1st team KR, 2nd team PR, honorable mention WR; Taco Dowler and Michael Wortham 2025). The
releases misspell two names the data has right: "Omar Aigbedlion" (2023) and "Justus, Perkins" (2023).

## Decided by Will (not errors)

- **Unpicking the last state keeps the picked towns.** With Montana and Billings picked, unpicking Montana sends
  State back to "All", and Billings stays picked, because "All" offers every town again. The Town dropdown still
  says "Town: Billings", so the filter is not hidden. Will chose to keep this as is (2026-12-17).

## Not covered

- The UM 2023, UM 2025 and MSU 2026 roster pages were not opened (chunk 3 checked all 8 roster counts).
- No phone check: this chunk changed no page code.
