import { describe, expect, it } from "vitest";
import { season } from "../data/test-helpers";
import { choicesToHonors, choicesToPositionGroups, choicesToSchools, choicesToStates, fixYearRange, OUTSIDE_US, stateOptions, yearsIn } from "./options";

const players =
[
    season({ state: "WA", hometown: "Seattle" }),
    season({ state: "MT", name: "Al One" }),
    season({ state: "MT", name: "Bo Two" }),
    season({ state: "BC", hometown: "North Vancouver", name: "Cy Three" }),
    season({ state: null, hometown: "Dakar", name: "Di Four", lat: null, lon: null }),
];

describe("stateOptions", () =>
{
    it("lists states with players by name, then Outside the US", () =>
    {
        expect(stateOptions(players).map((o) => o.label)).toEqual(["Montana", "Washington", "Outside the US"]);
    });

    it("leaves out Outside the US when everyone is in the US", () =>
    {
        expect(stateOptions([season()]).map((o) => o.value)).toEqual(["MT"]);
    });
});

describe("choicesToStates", () =>
{
    it("turns Outside the US into null, BC and the rest", () =>
    {
        const states = choicesToStates(new Set([OUTSIDE_US, "MT"]), players);
        expect(states).toEqual(new Set<string | null>(["MT", "BC", null]));
    });

    it("gives an empty set for no choices", () =>
    {
        expect(choicesToStates(new Set(), players).size).toBe(0);
    });
});

describe("narrowing choices", () =>
{
    it("keeps only valid values", () =>
    {
        expect(choicesToSchools(new Set(["UM", "nope"]))).toEqual(new Set(["UM"]));
        expect(choicesToHonors(new Set(["2nd team", "nope"]))).toEqual(new Set(["2nd team"]));
        expect(choicesToPositionGroups(new Set(["OL", "nope"]))).toEqual(new Set(["OL"]));
    });
});

describe("years", () =>
{
    it("lists distinct years, lowest first", () =>
    {
        expect(yearsIn([season({ year: 2025 }), season({ year: 2023 }), season({ year: 2025 })])).toEqual([2023, 2025]);
    });

    it("moves the other end when the range would cross", () =>
    {
        expect(fixYearRange(2025, 2024, "from")).toEqual({ yearFrom: 2025, yearTo: 2025 });
        expect(fixYearRange(2025, 2024, "to")).toEqual({ yearFrom: 2024, yearTo: 2024 });
        expect(fixYearRange(2023, 2026, "from")).toEqual({ yearFrom: 2023, yearTo: 2026 });
    });
});
