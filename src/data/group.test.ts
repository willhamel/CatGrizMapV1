import { describe, expect, it } from "vitest";
import { filterSeasons } from "./filters";
import type { Filters } from "./filters";
import { playerKey, townDots, townKey, townPanel, uniquePlayers } from "./group";
import { season, seasons } from "./test-helpers";

const allYears: Filters =
{
    schools: new Set(),
    positionGroups: new Set(),
    states: new Set(),
    towns: new Set(),
    honors: new Set(),
    yearFrom: 2023,
    yearTo: 2026,
};

const philipsburg = { hometown: "Philipsburg", state: "MT", highSchool: "Flint Creek", lat: 46.3322, lon: -113.2945 };

// Kade Cutler: MSU in 2023, then UM 2024-26 (as in the real data).
const kade = [
    season({ ...philipsburg, name: "Kade Cutler", school: "MSU", position: "DB", year: 2023 }),
    ...seasons([2024, 2025, 2026], { ...philipsburg, name: "Kade Cutler", school: "UM", position: "S" }),
];

describe("keys", () =>
{
    it("identifies a player by school and name, not by year", () =>
    {
        expect(playerKey(kade[1])).toBe(playerKey(kade[3]));
        expect(playerKey(kade[0])).not.toBe(playerKey(kade[1]));
    });

    it("identifies a town by name and state", () =>
    {
        expect(townKey(season({ hometown: "Columbia", state: "MO" })))
            .not.toBe(townKey(season({ hometown: "Columbia", state: "SC" })));
        expect(townKey(season({ hometown: "Dakar", state: null }))).toBe("Dakar|");
    });
});

describe("uniquePlayers", () =>
{
    it("keeps one row per player, the first one", () =>
    {
        const rows = seasons([2023, 2024, 2025, 2026], { name: "Four Years" });
        expect(uniquePlayers(rows)).toEqual([rows[0]]);
    });

    it("keeps Kade Cutler once for each school", () =>
    {
        expect(uniquePlayers(kade).map((row) => row.school)).toEqual(["MSU", "UM"]);
    });
});

describe("townDots", () =>
{
    it("counts a player once across seasons", () =>
    {
        const rows = [
            ...seasons([2023, 2024, 2025, 2026], { name: "Four Years" }),
            ...seasons([2025, 2026], { name: "Two Years" }),
        ];
        const dots = townDots(rows);
        expect(dots).toHaveLength(1);
        expect(dots[0].count).toBe(2);
    });

    it("gives Kade Cutler's town one Griz and one Cats dot, each counting him once", () =>
    {
        const dots = townDots(kade);
        expect(dots.map((dot) => [dot.school, dot.count])).toEqual([["UM", 1], ["MSU", 1]]);
        expect(dots.every((dot) => dot.townKey === "Philipsburg|MT")).toBe(true);
        expect(dots[0]).toMatchObject({ hometown: "Philipsburg", state: "MT", lat: 46.3322, lon: -113.2945 });
    });

    it("drops Kade Cutler's Cats dot when the years leave out 2023", () =>
    {
        const filtered = filterSeasons(kade, { ...allYears, yearFrom: 2024 });
        expect(townDots(filtered).map((dot) => dot.school)).toEqual(["UM"]);
    });

    it("counts a player once when several seasons match the filters", () =>
    {
        const rows = [
            ...seasons([2024, 2025], { name: "Honored Twice", allConference: "1st team" }),
            season({ name: "Not Honored", year: 2025 }),
        ];
        const filtered = filterSeasons(rows, { ...allYears, honors: new Set(["1st team"]) });
        expect(townDots(filtered).map((dot) => dot.count)).toEqual([1]);
    });

    it("keeps towns with the same name in different states apart", () =>
    {
        const rows = [
            season({ name: "A Player", hometown: "Columbia", state: "MO" }),
            season({ name: "B Player", hometown: "Columbia", state: "SC" }),
        ];
        expect(townDots(rows).map((dot) => dot.townKey)).toEqual(["Columbia|MO", "Columbia|SC"]);
    });

    it("gives players without coordinates no dot", () =>
    {
        const rows = [
            season({ name: "Adama Fall", hometown: "Dakar", state: null, lat: null, lon: null }),
            season({ name: "Mapped Player" }),
        ];
        expect(townDots(rows).map((dot) => dot.townKey)).toEqual(["Billings|MT"]);
    });

    it("puts the biggest dots first, then sorts by town and Griz before Cats", () =>
    {
        const rows = [
            season({ name: "Bozeman Cat", hometown: "Bozeman", school: "MSU" }),
            season({ name: "Bozeman Griz", hometown: "Bozeman", school: "UM" }),
            season({ name: "Helena One", hometown: "Helena" }),
            season({ name: "Helena Two", hometown: "Helena" }),
            season({ name: "Anaconda Griz", hometown: "Anaconda" }),
        ];
        expect(townDots(rows).map((dot) => `${dot.hometown} ${dot.school} ${dot.count}`)).toEqual([
            "Helena UM 2",
            "Anaconda UM 1",
            "Bozeman UM 1",
            "Bozeman MSU 1",
        ]);
    });

    it("returns no dots for no rows", () =>
    {
        expect(townDots([])).toEqual([]);
    });
});

describe("townPanel", () =>
{
    // Billings has several high schools for both schools in the real data.
    const billings = [
        season({ name: "Zach Adams", school: "UM", highSchool: "West" }),
        season({ name: "Adam Zimmer", school: "UM", highSchool: "West" }),
        season({ name: "Cole Brown", school: "UM", highSchool: "Central" }),
        season({ name: "Ben Senior", school: "UM", highSchool: "Senior" }),
        season({ name: "Ty Unknown", school: "UM", highSchool: null }),
        season({ name: "Eli Cat", school: "MSU", highSchool: "West", year: 2023 }),
        season({ name: "Eli Cat", school: "MSU", highSchool: "West", year: 2024 }),
        season({ name: "Abe Cat", school: "MSU", highSchool: "Skyview", allConference: "2nd team" }),
        season({ name: "Missoula Kid", hometown: "Missoula", highSchool: "Sentinel" }),
    ];

    it("shows a Griz section then a Cats section, grouped by high school", () =>
    {
        expect(townPanel(billings, "Billings|MT")).toEqual({
            townKey: "Billings|MT",
            hometown: "Billings",
            state: "MT",
            sections: [
                {
                    school: "UM",
                    highSchools: [
                        { highSchool: "Central", names: ["Cole Brown"] },
                        { highSchool: "Senior", names: ["Ben Senior"] },
                        { highSchool: "West", names: ["Adam Zimmer", "Zach Adams"] },
                        { highSchool: null, names: ["Ty Unknown"] },
                    ],
                },
                {
                    school: "MSU",
                    highSchools: [
                        { highSchool: "Skyview", names: ["Abe Cat"] },
                        { highSchool: "West", names: ["Eli Cat"] },
                    ],
                },
            ],
        });
    });

    it("sorts names by first name", () =>
    {
        const rows = [
            season({ name: "Zach Adams" }),
            season({ name: "Adam Zimmer" }),
            season({ name: "Adam Baker" }),
            season({ name: "beau Carter" }),
        ];
        const names = townPanel(rows, "Billings|MT")?.sections[0].highSchools[0].names;
        expect(names).toEqual(["Adam Baker", "Adam Zimmer", "beau Carter", "Zach Adams"]);
    });

    it("leaves out a school with no players from the town", () =>
    {
        const panel = townPanel(billings, "Missoula|MT");
        expect(panel?.sections.map((section) => section.school)).toEqual(["UM"]);
    });

    it("respects the filters it was given", () =>
    {
        const filtered = filterSeasons(billings, { ...allYears, honors: new Set(["2nd team"]) });
        expect(townPanel(filtered, "Billings|MT")?.sections).toEqual([
            { school: "MSU", highSchools: [{ highSchool: "Skyview", names: ["Abe Cat"] }] },
        ]);
    });

    it("lists Kade Cutler in both sections", () =>
    {
        const panel = townPanel(kade, "Philipsburg|MT");
        expect(panel?.sections).toEqual([
            { school: "UM", highSchools: [{ highSchool: "Flint Creek", names: ["Kade Cutler"] }] },
            { school: "MSU", highSchools: [{ highSchool: "Flint Creek", names: ["Kade Cutler"] }] },
        ]);
    });

    it("returns null for a town with no matching players", () =>
    {
        expect(townPanel(billings, "Butte|MT")).toBeNull();
    });

    it("works for a town with no state", () =>
    {
        const rows = [season({ name: "Adama Fall", hometown: "Dakar", state: null, highSchool: null, lat: null, lon: null })];
        expect(townPanel(rows, "Dakar|")).toMatchObject({ hometown: "Dakar", state: null });
    });
});
