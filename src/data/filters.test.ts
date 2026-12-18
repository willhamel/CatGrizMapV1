import { describe, expect, it } from "vitest";
import { defaultFilters, filterSeasons, seasonMatches } from "./filters";
import type { Filters } from "./filters";
import { season } from "./test-helpers";

const noFilters: Filters =
{
    schools: new Set(),
    positionGroups: new Set(),
    states: new Set(),
    towns: new Set(),
    honors: new Set(),
    yearFrom: 2023,
    yearTo: 2026,
};

function withFilters(overrides: Partial<Filters>): Filters
{
    return { ...noFilters, ...overrides };
}

const rows = [
    season({ name: "Griz Linebacker", school: "UM", position: "LB", state: "MT", year: 2023 }),
    season({ name: "Cat Fullback", school: "MSU", position: "FB", state: "WA", year: 2024 }),
    season({ name: "Cat Kicker", school: "MSU", position: "K/P", state: "TX", year: 2025, allConference: "1st team" }),
    season({ name: "Griz Safety", school: "UM", position: "S", state: "ID", year: 2026, allConference: "2nd team" }),
    season({ name: "Dakar Player", school: "UM", position: "DL", state: null, hometown: "Dakar", lat: null, lon: null, year: 2026 }),
];

function namesFor(filters: Filters): string[]
{
    return filterSeasons(rows, filters).map((row) => row.name);
}

describe("defaultFilters", () =>
{
    it("keeps every row and spans the data's years", () =>
    {
        const filters = defaultFilters(rows);
        expect(filters.yearFrom).toBe(2023);
        expect(filters.yearTo).toBe(2026);
        expect(filterSeasons(rows, filters)).toEqual(rows);
    });

    it("starts with every set empty, so Reset filters clears the town choices too", () =>
    {
        const filters = defaultFilters(rows);
        expect([filters.schools, filters.positionGroups, filters.states, filters.towns, filters.honors].map((set) => set.size))
            .toEqual([0, 0, 0, 0, 0]);
    });
});

describe("filterSeasons: empty sets mean all", () =>
{
    it("keeps every row when every set is empty", () =>
    {
        expect(filterSeasons(rows, noFilters)).toEqual(rows);
    });

    it("keeps rows with no state and no honor when those sets are empty", () =>
    {
        expect(namesFor(withFilters({ schools: new Set(["UM"]) }))).toContain("Dakar Player");
    });
});

describe("filterSeasons: years", () =>
{
    it("includes both ends of the range", () =>
    {
        expect(namesFor(withFilters({ yearFrom: 2024, yearTo: 2025 }))).toEqual(["Cat Fullback", "Cat Kicker"]);
    });

    it("allows a single year", () =>
    {
        expect(namesFor(withFilters({ yearFrom: 2026, yearTo: 2026 }))).toEqual(["Griz Safety", "Dakar Player"]);
    });

    it("matches nothing when the range is backwards", () =>
    {
        expect(namesFor(withFilters({ yearFrom: 2026, yearTo: 2023 }))).toEqual([]);
    });
});

describe("filterSeasons: one choice per filter", () =>
{
    it("filters by school", () =>
    {
        expect(namesFor(withFilters({ schools: new Set(["MSU"]) }))).toEqual(["Cat Fullback", "Cat Kicker"]);
    });

    it("filters by position group, not raw code", () =>
    {
        expect(namesFor(withFilters({ positionGroups: new Set(["RB"]) }))).toEqual(["Cat Fullback"]);
        expect(namesFor(withFilters({ positionGroups: new Set(["DB"]) }))).toEqual(["Griz Safety"]);
    });

    it("filters by state", () =>
    {
        expect(namesFor(withFilters({ states: new Set(["MT"]) }))).toEqual(["Griz Linebacker"]);
    });

    it("leaves out players with no state when states are chosen", () =>
    {
        expect(namesFor(withFilters({ states: new Set(["MT", "WA", "TX", "ID"]) }))).not.toContain("Dakar Player");
    });

    it("picks players with no state through null", () =>
    {
        expect(namesFor(withFilters({ states: new Set([null]) }))).toEqual(["Dakar Player"]);
    });

    it("filters by honor level and leaves out seasons with no honor", () =>
    {
        expect(namesFor(withFilters({ honors: new Set(["1st team"]) }))).toEqual(["Cat Kicker"]);
        expect(namesFor(withFilters({ honors: new Set(["honorable mention"]) }))).toEqual([]);
    });
});

describe("filterSeasons: several choices per filter", () =>
{
    it("keeps a row that matches any choice within a filter", () =>
    {
        expect(namesFor(withFilters({ positionGroups: new Set(["LB", "Specialists"]) })))
            .toEqual(["Griz Linebacker", "Cat Kicker"]);
        expect(namesFor(withFilters({ states: new Set(["WA", "ID", null]) })))
            .toEqual(["Cat Fullback", "Griz Safety", "Dakar Player"]);
        expect(namesFor(withFilters({ honors: new Set(["1st team", "2nd team"]) })))
            .toEqual(["Cat Kicker", "Griz Safety"]);
    });

    it("needs a row to match every filter at once", () =>
    {
        const filters = withFilters({
            schools: new Set(["UM"]),
            honors: new Set(["1st team", "2nd team"]),
            positionGroups: new Set(["DB", "Specialists"]),
        });
        expect(namesFor(filters)).toEqual(["Griz Safety"]);
    });
});

describe("filterSeasons: one season must match every filter (decision 6)", () =>
{
    // Linebacker in 2024, then an honored safety in 2025.
    const switcher = [
        season({ name: "Pat Switch", position: "LB", year: 2024 }),
        season({ name: "Pat Switch", position: "S", year: 2025, allConference: "1st team" }),
    ];

    it("matches when any one season in the years matches", () =>
    {
        const filters = withFilters({ honors: new Set(["1st team"]) });
        expect(filterSeasons(switcher, filters).map((row) => row.year)).toEqual([2025]);
    });

    it("does not mix filters across seasons", () =>
    {
        const filters = withFilters({ positionGroups: new Set(["LB"]), honors: new Set(["1st team"]) });
        expect(filterSeasons(switcher, filters)).toEqual([]);
    });

    it("ignores matching seasons outside the chosen years", () =>
    {
        const filters = withFilters({ honors: new Set(["1st team"]), yearFrom: 2023, yearTo: 2024 });
        expect(filterSeasons(switcher, filters)).toEqual([]);
    });
});

describe("seasonMatches", () =>
{
    it("rejects a position code outside the table when groups are chosen", () =>
    {
        const odd = season({ position: "XX" });
        expect(seasonMatches(odd, noFilters)).toBe(true);
        expect(seasonMatches(odd, withFilters({ positionGroups: new Set(["LB"]) }))).toBe(false);
    });
});

describe("filterSeasons: towns (chunk 7b)", () =>
{
    const townRows = [
        season({ name: "Billings Griz", school: "UM", hometown: "Billings", state: "MT" }),
        season({ name: "Billings Cat", school: "MSU", hometown: "Billings", state: "MT" }),
        season({ name: "Helena Griz", school: "UM", hometown: "Helena", state: "MT" }),
        // Same town name, different state: a different town.
        season({ name: "Helena Alabaman", school: "MSU", hometown: "Helena", state: "AL" }),
        season({ name: "Dakar Player", school: "UM", hometown: "Dakar", state: null, lat: null, lon: null }),
    ];
    const names = (filters: Filters): string[] => filterSeasons(townRows, filters).map((row) => row.name);

    it("keeps both schools' players from a picked town", () =>
    {
        expect(names(withFilters({ towns: new Set(["Billings|MT"]) }))).toEqual(["Billings Griz", "Billings Cat"]);
    });

    it("tells towns with the same name apart by state", () =>
    {
        expect(names(withFilters({ towns: new Set(["Helena|MT"]) }))).toEqual(["Helena Griz"]);
    });

    it("takes several towns, including one with no state", () =>
    {
        expect(names(withFilters({ towns: new Set(["Helena|AL", "Dakar|"]) }))).toEqual(["Helena Alabaman", "Dakar Player"]);
    });

    it("combines with the other filters", () =>
    {
        expect(names(withFilters({ towns: new Set(["Billings|MT"]), schools: new Set(["MSU"]) }))).toEqual(["Billings Cat"]);
    });
});
