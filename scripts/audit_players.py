"""Chunk 8 accuracy audit: recount the raw CSV on its own and compare with public/players.json.

Written apart from build_players.py on purpose (plain csv, no pandas, its own copy of the fixes from PLAN.md),
so a mistake in the build step is not simply repeated here. Prints a report; changes no files.

Run: .venv/Scripts/python.exe scripts/audit_players.py
"""

import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "players_2023_2026.csv"
JSON_PATH = ROOT / "public" / "players.json"

# PLAN.md "Fixes the data step applies", rule 1 exceptions, typed again here from the plan.
SCHOOL_EXCEPTIONS = {
    "Del Oro High School": "Del Oro",
    "Central Union)": "Central Union",
    "Simi Valley HS (CA)": "Simi Valley",
    "IMG Academy (Fla.)": "IMG Academy",
    "Lone Peak/IMG Academy (Florida)": "Lone Peak/IMG Academy",
    "Saco/Malta played FB at Malta": "Saco/Malta",
    "Elanor Roosevelt HS": "Eleanor Roosevelt",
    "Monomonie Falls": "Menomonee Falls",
}

GROUPS = {
    "QB": ["QB"],
    "RB": ["RB", "FB"],
    "WR": ["WR"],
    "TE": ["TE", "TE/FB"],
    "OL": ["OL", "OT", "OG", "C/OG", "C", "OG/C", "OT/OG"],
    "DL": ["DL", "DE", "DT"],
    "LB": ["LB"],
    "DB": ["DB", "S", "CB", "S/N"],
    "Specialists": ["K", "KP", "LS", "P", "K/P", "P/K", "PK", "P/KO"],
    "Athlete": ["ATH"],
}
GROUP_OF = {code: group for group, codes in GROUPS.items() for code in codes}

# The page's "Outside the US" choice: no state, or a Canadian province (chunk 4).
OUTSIDE = {None, "BC", "QC"}

problems: list[str] = []


def fix_school(name: str) -> str:
    if name in SCHOOL_EXCEPTIONS:
        return SCHOOL_EXCEPTIONS[name]
    if name.endswith(" HS"):
        return name[: -len(" HS")]
    return name


def expected_rows() -> list[dict]:
    """The raw CSV with the plan's fixes applied, in the same shape as players.json."""
    rows = []
    with RAW.open(encoding="utf-8-sig", newline="") as f:
        for raw in csv.DictReader(f):
            row = {
                "id": raw["id"],
                "name": raw["name"],
                "position": raw["position"],
                "hometown": raw["hometown"].replace("\u2019", "'"),
                "highSchool": fix_school(raw["high school"]) if raw["high school"] else None,
                "state": raw["state"] or None,
                "year": int(raw["year"]),
                "sourceUrl": raw["sourceUrl"],
                "school": raw["school"],
                "lat": float(raw["lat"]) if raw["lat"] else None,
                "lon": float(raw["lon"]) if raw["lon"] else None,
            }
            if raw["allConference"]:
                row["allConference"] = raw["allConference"]
            rows.append(row)
    return rows


def compare(expected: list[dict], actual: list[dict]) -> None:
    exp = {r["id"]: r for r in expected}
    act = {r["id"]: r for r in actual}
    if len(exp) != len(expected):
        problems.append("raw CSV has duplicate ids")
    for missing in sorted(exp.keys() - act.keys()):
        problems.append(f"in raw CSV, not in players.json: {missing}")
    for extra in sorted(act.keys() - exp.keys()):
        problems.append(f"in players.json, not in raw CSV: {extra}")
    for pid in sorted(exp.keys() & act.keys()):
        e, a = exp[pid], act[pid]
        for field in sorted(set(e) | set(a)):
            if e.get(field) != a.get(field):
                problems.append(f"{pid} {field}: expected {e.get(field)!r}, players.json has {a.get(field)!r}")


def key(r: dict) -> tuple:
    return (r["school"], r["name"])


def town(r: dict) -> tuple:
    return (r["hometown"], r["state"])


def shown(rows: list[dict], *, schools=None, groups=None, states=None, towns=None, honors=None,
          year_from=2023, year_to=2026) -> list[dict]:
    """Decision 6, written again: season rows that pass every filter; None means all."""
    out = []
    for r in rows:
        if not (year_from <= r["year"] <= year_to):
            continue
        if schools and r["school"] not in schools:
            continue
        if groups and GROUP_OF[r["position"]] not in groups:
            continue
        if states and r["state"] not in states:
            continue
        if towns and town(r) not in towns:
            continue
        if honors and r.get("allConference") not in honors:
            continue
        out.append(r)
    return out


def summary(seasons: list[dict]) -> str:
    """The page's result line, worked out here: unique players, mapped towns, players listed below the map."""
    players = {key(r): r for r in seasons}
    mapped_towns = {town(r) for r in players.values() if r["state"] not in OUTSIDE}
    listed = sum(1 for r in players.values() if r["state"] in OUTSIDE)
    by_school = Counter(s for s, _ in players)
    text = f"{len(players)} players from {len(mapped_towns)} mapped towns"
    text += f"; {listed} listed below the map." if listed else "."
    return f"{text}  (UM {by_school['UM']}, MSU {by_school['MSU']})"


def main() -> None:
    expected = expected_rows()
    actual = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    compare(expected, actual)

    # Checks on the fixed rows themselves.
    for r in expected:
        if r["position"] not in GROUP_OF:
            problems.append(f"{r['id']}: position {r['position']} not in the group table")
        if (r["lat"] is None) != (r["lon"] is None):
            problems.append(f"{r['id']}: only one coordinate")
    fixed_in_place = defaultdict(set)
    for r in expected:
        fixed_in_place[key(r)].add((r["hometown"], r["state"], r["highSchool"]))
    for k, places in fixed_in_place.items():
        if len(places) > 1:
            problems.append(f"{k}: hometown/state/high school change between seasons: {places}")
    coords = defaultdict(set)
    for r in expected:
        coords[town(r)].add((r["lat"], r["lon"]))
    for t, c in coords.items():
        if len(c) > 1:
            problems.append(f"town {t} has {len(c)} sets of coordinates")
    # Concord, CA and Concord, NC must be two towns; so must any repeated town name.
    by_name = defaultdict(set)
    for r in expected:
        by_name[r["hometown"]].add(r["state"])
    repeated = {n: s for n, s in by_name.items() if len(s) > 1}

    print("== Recount: raw CSV + fixes vs players.json ==")
    print(f"rows: raw {len(expected)}, players.json {len(actual)}")
    print("problems:" if problems else "problems: none")
    for p in problems:
        print("  " + p)

    print("\n== Season rows per school and year ==")
    rows = Counter((r["school"], r["year"]) for r in expected)
    for school in ("UM", "MSU"):
        print(f"  {school}: " + ", ".join(f"{y} {rows[(school, y)]}" for y in range(2023, 2027)))
    print(f"unique players: {len({key(r) for r in expected})}")
    print(f"towns: {len({town(r) for r in expected})}; town names in more than one state: {repeated}")
    by_person = defaultdict(set)
    for r in expected:
        by_person[r["name"]].add(r["school"])
    print("same name at both schools:", sorted(n for n, s in by_person.items() if len(s) > 1))

    print("\n== All-conference season rows ==")
    honors = defaultdict(list)
    for r in expected:
        if "allConference" in r:
            honors[(r["year"], r["school"], r["allConference"])].append(f"{r['name']} ({r['position']})")
    for k in sorted(honors):
        print(f"  {k[0]} {k[1]} {k[2]}: {len(honors[k])}: " + "; ".join(sorted(honors[k])))

    print("\n== Montanans on the 2026 rosters (NBC Montana: 49 Bobcats, 30 Griz) ==")
    for school in ("MSU", "UM"):
        n = sum(1 for r in expected if r["year"] == 2026 and r["school"] == school and r["state"] == "MT")
        print(f"  {school} 2026 from MT: {n}")

    print("\n== Filter settings (what the page's result line should say) ==")
    settings = {
        "no filters": {},
        "UM only": {"schools": {"UM"}},
        "MSU only, 2026 to 2026": {"schools": {"MSU"}, "year_from": 2026, "year_to": 2026},
        "QB, 2024 to 2025": {"groups": {"QB"}, "year_from": 2024, "year_to": 2025},
        "State MT": {"states": {"MT"}},
        "State MT, 2026 to 2026": {"states": {"MT"}, "year_from": 2026, "year_to": 2026},
        "All-conference 1st team": {"honors": {"1st team"}},
        "WA + OR, DL + LB": {"states": {"WA", "OR"}, "groups": {"DL", "LB"}},
        "Town Billings, MT": {"towns": {("Billings", "MT")}},
        "Town Billings, MT, MSU only": {"towns": {("Billings", "MT")}, "schools": {"MSU"}},
        "State MT + towns Billings, Butte, Kalispell": {"states": {"MT"},
            "towns": {("Billings", "MT"), ("Butte", "MT"), ("Kalispell", "MT")}},
        "Outside the US": {"states": OUTSIDE},
        "Town Dakar": {"towns": {("Dakar", None)}},
        "Town Concord, CA": {"towns": {("Concord", "CA")}},
        "Town Concord, NC": {"towns": {("Concord", "NC")}},
        "Towns Concord, CA + Concord, NC": {"towns": {("Concord", "CA"), ("Concord", "NC")}},
    }
    for label, f in settings.items():
        print(f"  {label}: {summary(shown(expected, **f))}")

    print("\n== Players in some towns (school: names) ==")
    for t in [("Billings", "MT"), ("Concord", "CA"), ("Concord", "NC"), ("Dakar", None), ("Melbourne", None)]:
        players = sorted({key(r) for r in expected if town(r) == t})
        print(f"  {t}: " + "; ".join(f"{s} {n}" for s, n in players))


if __name__ == "__main__":
    main()
