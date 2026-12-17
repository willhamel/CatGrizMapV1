"""Build public/players.json from the raw roster CSV.

Run from the repo root:  .venv/Scripts/python.exe scripts/build_players.py

What it does (PLAN.md, "The data"):
  1. Reads data/raw/players_2023_2026.csv. The raw file is never changed.
  2. Applies the fixes Will approved and logs every change to data/reports/changes.csv.
  3. Checks every rule that src/data/parse.ts checks, plus the position table, the one-player rule
     (a player's hometown, state and high school never change between seasons) and the roster counts.
     Any failure stops the script with a list of every problem, and nothing is written.
  4. Writes public/players.json.
  5. Cross-checks each town's coordinates against the Census Gazetteer places file and writes the towns
     that need a look to data/reports/geocode_check.csv, for Will to review. Coordinates are never changed here.
"""

from __future__ import annotations

import csv
import json
import math
import re
import sys
import unicodedata
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
RAW_CSV = ROOT / "data" / "raw" / "players_2023_2026.csv"
EXCEPTIONS_CSV = ROOT / "data" / "raw" / "roster_exceptions_2023_2026.csv"
GAZETTEER = ROOT / "data" / "raw" / "gazetteer" / "2026_Gaz_place_national.txt"
OUT_JSON = ROOT / "public" / "players.json"
CHANGES_CSV = ROOT / "data" / "reports" / "changes.csv"
GEOCODE_CSV = ROOT / "data" / "reports" / "geocode_check.csv"

RAW_COLUMNS = [
    "id", "name", "position", "hometown", "state", "year", "sourceUrl",
    "school", "lat", "lon", "allConference", "high school",
]

# Same order as the Player type in src/data/types.ts.
JSON_FIELDS = [
    "id", "name", "position", "hometown", "highSchool", "state", "year",
    "sourceUrl", "school", "lat", "lon", "allConference",
]

SCHOOLS = {"MSU", "UM"}
ALL_CONFERENCE = {"1st team", "2nd team", "honorable mention"}
MIN_YEAR, MAX_YEAR = 1963, 2026  # parse.ts isYear

# Must match src/data/positions.ts. The script fails on any code not listed.
POSITION_GROUPS = {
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
POSITION_CODES = {code for codes in POSITION_GROUPS.values() for code in codes}

# Roster rows per team-season (data/player_workbook_plan_2023_2026.md, "Source coverage").
EXPECTED_COUNTS = {
    ("MSU", 2023): 109, ("UM", 2023): 110,
    ("MSU", 2024): 109, ("UM", 2024): 113,
    ("MSU", 2025): 105, ("UM", 2025): 107,
    ("MSU", 2026): 109, ("UM", 2026): 110,
}

ROSTER_URL = {
    "MSU": "https://msubobcats.com/sports/football/roster/{year}",
    "UM": "https://gogriz.com/sports/football/roster/{year}",
}

# Fix 1: high school names that need more than dropping a trailing " HS" (approved in Will's Sheet).
HIGH_SCHOOL_EXCEPTIONS = {
    "Del Oro High School": "Del Oro",
    "Central Union)": "Central Union",
    "Simi Valley HS (CA)": "Simi Valley",
    "IMG Academy (Fla.)": "IMG Academy",
    "Lone Peak/IMG Academy (Florida)": "Lone Peak/IMG Academy",
    "Saco/Malta played FB at Malta": "Saco/Malta",
    "Elanor Roosevelt HS": "Eleanor Roosevelt",
    # Will, 2026-12-16: Julius Davis went to Menomonee Falls High School (see data/location_exceptions.csv).
    "Monomonie Falls": "Menomonee Falls",
}

GEOCODE_LIMIT_KM = 10.0

# Not on the US map: these rows are listed below the map instead (PLAN.md decision 9).
NON_US_STATES = {"BC", "QC"}


class Changes:
    """Collects every change the fixes make, for data/reports/changes.csv."""

    def __init__(self) -> None:
        self.rows: list[dict[str, str]] = []

    def log(self, player_id: str, field: str, old: object, new: object, rule: str) -> None:
        self.rows.append({
            "id": player_id,
            "field": field,
            "old": "" if old is None else str(old),
            "new": "(null)" if new is None else ("(removed)" if new is REMOVED else str(new)),
            "rule": rule,
        })


REMOVED = object()  # marks a row dropped by fix 4 in the change log


def clean_high_school(name: str) -> tuple[str, str]:
    """Returns the cleaned name and the rule that changed it ("" if unchanged)."""
    if name in HIGH_SCHOOL_EXCEPTIONS:
        return HIGH_SCHOOL_EXCEPTIONS[name], "1: high school name (exception)"
    if name.endswith(" HS"):
        return name[: -len(" HS")], "1: high school name (drop trailing HS)"
    return name, ""


def read_raw() -> pd.DataFrame:
    df = pd.read_csv(RAW_CSV, dtype=str, keep_default_na=False, encoding="utf-8")
    if list(df.columns) != RAW_COLUMNS:
        sys.exit(f"Unexpected columns in {RAW_CSV.name}: {list(df.columns)}")
    return df


def apply_fixes(df: pd.DataFrame, changes: Changes) -> list[dict[str, object]]:
    """Fixes 1-4 from PLAN.md. Returns one dict per kept row, with JSON field names."""
    exceptions = pd.read_csv(EXCEPTIONS_CSV, dtype=str, keep_default_na=False, encoding="utf-8-sig")
    excluded = {(r["school"], r["year"], r["name"]) for _, r in exceptions.iterrows()}

    records: list[dict[str, object]] = []
    for _, row in df.iterrows():
        player_id = row["id"]

        # Fix 4: the official online roster decides who's on the map.
        if (row["school"], row["year"], row["name"]) in excluded:
            changes.log(player_id, "row", row["name"], REMOVED, "4: not on the official online roster")
            continue

        high_school, rule = clean_high_school(row["high school"])
        if rule:
            changes.log(player_id, "highSchool", row["high school"], high_school, rule)

        # Fix 2: curly apostrophe in Coeur d'Alene.
        hometown = row["hometown"]
        if "’" in hometown:
            fixed = hometown.replace("’", "'")
            changes.log(player_id, "hometown", hometown, fixed, "2: straight apostrophe")
            hometown = fixed

        # Fix 3: blank state -> null.
        state: str | None = row["state"]
        if state == "":
            changes.log(player_id, "state", "", None, "3: blank state becomes null")
            state = None

        record: dict[str, object] = {
            "id": player_id,
            "name": row["name"],
            "position": row["position"],
            "hometown": hometown,
            "highSchool": high_school if high_school != "" else None,
            "state": state,
            "year": parse_int(row["year"]),
            "sourceUrl": row["sourceUrl"],
            "school": row["school"],
            "lat": parse_float(row["lat"]),
            "lon": parse_float(row["lon"]),
        }
        # A blank honor means no key at all (parse.ts rejects any allConference value it doesn't know).
        if row["allConference"] != "":
            record["allConference"] = row["allConference"]
        records.append(record)
    return records


def parse_int(text: str) -> int | str:
    """The int, or the original text so validation can report it."""
    return int(text) if re.fullmatch(r"\d+", text) else text


def parse_float(text: str) -> float | str | None:
    if text == "":
        return None
    try:
        value = float(text)
    except ValueError:
        return text
    return value if math.isfinite(value) else text


def validate(records: list[dict[str, object]]) -> list[str]:
    """Every rule from parse.ts, plus the data rules in PLAN.md. Returns all problems found."""
    errors: list[str] = []

    def err(record: dict[str, object], message: str) -> None:
        errors.append(f"{record.get('id')}: {message}")

    seen_ids: set[object] = set()
    for r in records:
        # parse.ts: required strings.
        for field in ["id", "name", "position", "hometown", "sourceUrl"]:
            value = r[field]
            if not isinstance(value, str) or value == "":
                err(r, f"{field} must be a non-empty string, got {value!r}")
        # parse.ts: nullable strings.
        for field in ["highSchool", "state"]:
            value = r[field]
            if value is not None and (not isinstance(value, str) or value == ""):
                err(r, f"{field} must be a non-empty string or null, got {value!r}")
        # Stray spaces or curly quotes would split one town or school into two.
        for field in ["name", "position", "hometown", "highSchool", "state"]:
            value = r[field]
            if isinstance(value, str):
                if value != value.strip() or "  " in value:
                    err(r, f"{field} has extra spaces: {value!r}")
                if re.search("[‘’“”]", value):
                    err(r, f"{field} has a curly quote: {value!r}")
                if value != unicodedata.normalize("NFC", value):
                    err(r, f"{field} is not NFC-normalized: {value!r}")
        if r["school"] not in SCHOOLS:
            err(r, f"school must be MSU or UM, got {r['school']!r}")
        year = r["year"]
        if not isinstance(year, int) or not MIN_YEAR <= year <= MAX_YEAR:
            err(r, f"year must be an integer {MIN_YEAR}-{MAX_YEAR}, got {year!r}")
        lat, lon = r["lat"], r["lon"]
        if lat is not None and (not isinstance(lat, float) or not -90 <= lat <= 90):
            err(r, f"lat must be -90 to 90 or null, got {lat!r}")
        if lon is not None and (not isinstance(lon, float) or not -180 <= lon <= 180):
            err(r, f"lon must be -180 to 180 or null, got {lon!r}")
        if (lat is None) != (lon is None):
            err(r, "lat and lon must both be numbers or both be null")
        if "allConference" in r and r["allConference"] not in ALL_CONFERENCE:
            err(r, f"allConference not recognized: {r['allConference']!r}")

        # PLAN.md: positions, ids and sources.
        if r["position"] not in POSITION_CODES:
            err(r, f"position code not in the position table: {r['position']!r}")
        if r["id"] in seen_ids:
            err(r, "duplicate id")
        seen_ids.add(r["id"])
        if isinstance(r["school"], str) and isinstance(year, int):
            if not str(r["id"]).startswith(f"{r['school'].lower()}-{year}-"):
                err(r, f"id doesn't start with school and year: {r['id']!r}")
            if r["school"] in ROSTER_URL and r["sourceUrl"] != ROSTER_URL[r["school"]].format(year=year):
                err(r, f"sourceUrl isn't that season's roster page: {r['sourceUrl']!r}")
        if r["state"] is None and lat is not None:
            err(r, "has coordinates but no state")

    # One player across seasons: the same name at the same school.
    by_player: dict[tuple[object, object], list[dict[str, object]]] = {}
    for r in records:
        by_player.setdefault((r["school"], r["name"]), []).append(r)
    for (school, name), seasons in by_player.items():
        years = [s["year"] for s in seasons]
        if len(years) != len(set(years)):
            errors.append(f"{school} {name}: more than one row in the same season {sorted(map(str, years))}")
        for field in ["hometown", "state", "highSchool"]:
            values = {s[field] for s in seasons}
            if len(values) > 1:
                errors.append(f"{school} {name}: {field} changes between seasons: {sorted(map(str, values))}")

    # One town, one place: a town's rows must share coordinates, or its dot would split.
    by_town: dict[tuple[object, object], set[tuple[object, object]]] = {}
    for r in records:
        by_town.setdefault((r["hometown"], r["state"]), set()).add((r["lat"], r["lon"]))
    for (hometown, state), coords in by_town.items():
        if len(coords) > 1:
            errors.append(f"{hometown}, {state}: rows have different coordinates {sorted(map(str, coords))}")

    # Roster counts per team-season.
    counts: dict[tuple[object, object], int] = {}
    for r in records:
        key = (r["school"], r["year"])
        counts[key] = counts.get(key, 0) + 1
    if counts != EXPECTED_COUNTS:
        errors.append(f"team-season counts {sorted(counts.items(), key=str)} != expected {sorted(EXPECTED_COUNTS.items())}")

    return errors


def write_json(records: list[dict[str, object]]) -> None:
    ordered = [{f: r[f] for f in JSON_FIELDS if f in r} for r in records]
    # One player per line keeps git diffs readable.
    lines = ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in ordered)
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(f"[\n{lines}\n]\n", encoding="utf-8", newline="\n")


def write_csv(path: Path, fieldnames: list[str], rows: list[dict[str, object]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    # utf-8-sig adds a BOM so Excel shows accents and curly quotes correctly.
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


# ---- Geocode check -------------------------------------------------------------------------------------------

# Gazetteer NAME = place name + its legal type, e.g. "Bozeman city", "Big Sky CDP".
GAZ_SUFFIX = re.compile(
    r"\s+(?:city and borough|consolidated government \(balance\)|metropolitan government \(balance\)"
    r"|unified government \(balance\)|\(balance\)|city|town|village|borough|municipality|CDP|plantation"
    r"|township|urban county|charter township)$"
)


# Roster town names the Census calls something else. Only for the geocode check; the data keeps the roster name.
GAZETTEER_ALIASES = {
    ("HI", "Honolulu"): "Urban Honolulu",
    ("HI", "Kamuela"): "Waimea",  # Kamuela is the post-office name for Waimea, Hawaii County
    ("HI", "Kona"): "Kailua",  # Kailua-Kona
    ("CA", "Valencia"): "Santa Clarita",
}


def place_key(name: str) -> str:
    """A loose key for matching town names: case, accents, apostrophes, periods and Saint/St. don't count."""
    text = unicodedata.normalize("NFKD", name)
    text = "".join(c for c in text if not unicodedata.combining(c)).lower()
    text = re.sub(r"['’ʻ.]", "", text)
    text = re.sub(r"\bsaint\b", "st", text)
    return re.sub(r"\s+", " ", text).strip()


def gazetteer_name(raw: str) -> str:
    previous = None
    name = raw
    while previous != name:
        previous = name
        name = GAZ_SUFFIX.sub("", name)
    return name


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def geocode_check(records: list[dict[str, object]]) -> tuple[list[dict[str, object]], dict[str, int]]:
    gaz = pd.read_csv(GAZETTEER, sep="|", dtype=str, keep_default_na=False, encoding="utf-8")
    gaz.columns = [c.strip() for c in gaz.columns]
    places: dict[tuple[str, str], list[tuple[str, float, float]]] = {}
    for _, g in gaz.iterrows():
        name = gazetteer_name(g["NAME"])
        entry = (g["NAME"], float(g["INTPTLAT"]), float(g["INTPTLONG"]))
        places.setdefault((g["USPS"], place_key(name)), []).append(entry)
        # "Butte-Silver Bow (balance)", "Anaconda-Deer Lodge County": also findable as "Butte", "Anaconda".
        if "-" in name:
            places.setdefault((g["USPS"], place_key(name.split("-")[0])), []).append(entry)

    towns: dict[tuple[str, str], dict[str, object]] = {}
    for r in records:
        key = (str(r["hometown"]), "" if r["state"] is None else str(r["state"]))
        town = towns.setdefault(key, {"lat": r["lat"], "lon": r["lon"], "players": set(), "rows": 0})
        town["players"].add((r["school"], r["name"]))
        town["rows"] += 1

    report: list[dict[str, object]] = []
    summary = {"towns": len(towns), "within limit": 0, "far": 0, "not found": 0, "not checked": 0}
    for (hometown, state), town in sorted(towns.items()):
        base = {
            "hometown": hometown, "state": state, "players": len(town["players"]), "rows": town["rows"],
            "lat": town["lat"], "lon": town["lon"],
        }
        if state == "" or state in NON_US_STATES or town["lat"] is None:
            summary["not checked"] += 1
            report.append({**base, "status": "not checked (outside the US)", "gazetteer_name": "",
                           "gazetteer_lat": "", "gazetteer_lon": "", "distance_km": "", "other_matches": ""})
            continue
        lookup = GAZETTEER_ALIASES.get((state, hometown), hometown)
        if lookup != hometown:
            summary["matched via alias"] = summary.get("matched via alias", 0) + 1
        matches = places.get((state, place_key(lookup)), [])
        if not matches:
            summary["not found"] += 1
            report.append({**base, "status": "not found in Gazetteer", "gazetteer_name": "",
                           "gazetteer_lat": "", "gazetteer_lon": "", "distance_km": "", "other_matches": ""})
            continue
        lat, lon = float(town["lat"]), float(town["lon"])
        ranked = sorted(matches, key=lambda m: haversine_km(lat, lon, m[1], m[2]))
        best = ranked[0]
        distance = haversine_km(lat, lon, best[1], best[2])
        others = "; ".join(m[0] for m in ranked[1:])
        if distance <= GEOCODE_LIMIT_KM:
            summary["within limit"] += 1
            continue
        summary["far"] += 1
        report.append({**base, "status": f"more than {GEOCODE_LIMIT_KM:g} km apart", "gazetteer_name": best[0],
                       "gazetteer_lat": best[1], "gazetteer_lon": best[2], "distance_km": round(distance, 1),
                       "other_matches": others})
    order = {"more than": 0, "not found": 1, "not checked": 2}
    report.sort(key=lambda row: (next(v for k, v in order.items() if str(row["status"]).startswith(k)),
                                 -float(row["distance_km"] or 0), row["state"], row["hometown"]))
    return report, summary


def main() -> None:
    changes = Changes()
    records = apply_fixes(read_raw(), changes)

    errors = validate(records)
    if errors:
        print(f"{len(errors)} problem(s); nothing written:", file=sys.stderr)
        for e in errors:
            print(f"  {e}", file=sys.stderr)
        sys.exit(1)

    write_json(records)
    write_csv(CHANGES_CSV, ["id", "field", "old", "new", "rule"], changes.rows)
    report, summary = geocode_check(records)
    write_csv(GEOCODE_CSV, ["status", "hometown", "state", "players", "rows", "lat", "lon", "gazetteer_name",
                            "gazetteer_lat", "gazetteer_lon", "distance_km", "other_matches"], report)

    by_rule: dict[str, int] = {}
    for c in changes.rows:
        by_rule[c["rule"]] = by_rule.get(c["rule"], 0) + 1
    print(f"Wrote {OUT_JSON.relative_to(ROOT)}: {len(records)} rows, "
          f"{len({(r['school'], r['name']) for r in records})} players.")
    print(f"Wrote {CHANGES_CSV.relative_to(ROOT)}: {len(changes.rows)} changes")
    for rule, n in sorted(by_rule.items()):
        print(f"  {n:4} {rule}")
    print(f"Wrote {GEOCODE_CSV.relative_to(ROOT)}: {summary}")


if __name__ == "__main__":
    main()
