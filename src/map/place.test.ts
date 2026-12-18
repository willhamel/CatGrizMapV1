import { describe, expect, it } from "vitest";
import { season } from "../data/test-helpers";
import { townDots } from "../data/group";
import { dotRadius, isOnMap, legendCounts, maxDotCount, outsideTowns, placeDots, splitByMap } from "./place";
import type { Project } from "./place";

// A fake projection: x = lon * 10, y = -lat * 10, and nothing west of -130 is on the map.
const project: Project = (lon, lat) => (lon < -130 ? null : [lon * 10, -lat * 10]);
const radiusOf = (count: number): number => count * 2;

describe("isOnMap / splitByMap", () =>
{
    it("draws a US town with coordinates", () =>
    {
        expect(isOnMap(season(), project)).toBe(true);
    });

    it("lists players with no coordinates (Dakar)", () =>
    {
        expect(isOnMap(season({ hometown: "Dakar", state: null, lat: null, lon: null }), project)).toBe(false);
    });

    it("lists a Canadian town even though it has coordinates", () =>
    {
        expect(isOnMap(season({ hometown: "Montreal", state: "QC", lat: 45.5, lon: -73.6 }), project)).toBe(false);
    });

    it("lists a US town the projection cannot place", () =>
    {
        expect(isOnMap(season({ lon: -140 }), project)).toBe(false);
    });

    it("splits rows into the two groups", () =>
    {
        const here = season({ name: "Here Player" });
        const gone = season({ name: "Gone Player", hometown: "Dakar", state: null, lat: null, lon: null });
        const result = splitByMap([here, gone], project);
        expect(result.onMap).toEqual([here]);
        expect(result.outside).toEqual([gone]);
    });
});

describe("dotRadius / maxDotCount", () =>
{
    const size = { min: 5, max: 16 };

    it("gives a 1-player town the smallest radius and the biggest dot the largest", () =>
    {
        expect(dotRadius(1, 21, size)).toBe(5);
        expect(dotRadius(21, 21, size)).toBe(16);
    });

    it("grows with the square root of the count in between", () =>
    {
        // 6 players is a quarter of the way from 1 to 21, so half the way from 5 px to 16 px.
        expect(dotRadius(6, 21, size)).toBeCloseTo(10.5);
        expect(dotRadius(2, 21, size)).toBeGreaterThan(5);
        expect(dotRadius(2, 21, size)).toBeLessThan(dotRadius(3, 21, size));
    });

    it("stays within the range, even for a count past the top", () =>
    {
        expect(dotRadius(40, 21, size)).toBe(16);
        expect(dotRadius(0, 21, size)).toBe(5);
    });

    it("uses the largest radius when every town has one player", () =>
    {
        expect(dotRadius(1, 1, size)).toBe(16);
    });

    it("finds the biggest dot, and is never below 1", () =>
    {
        const dots = townDots([season({ name: "A" }), season({ name: "B" }), season({ name: "C", hometown: "Butte" })]);
        expect(maxDotCount(dots)).toBe(2);
        expect(maxDotCount([])).toBe(1);
    });
});

describe("placeDots", () =>
{
    it("puts a lone dot on the town", () =>
    {
        const dots = townDots([season({ lon: -108, lat: 45 })]);
        const [placed] = placeDots(dots, project, radiusOf);
        expect(placed?.x).toBe(-1080);
        expect(placed?.y).toBe(-450);
        expect(placed?.r).toBe(2);
    });

    it("puts the Griz dot left and the Cats dot right when a town has both", () =>
    {
        const dots = townDots([
            season({ name: "Griz One", school: "UM", lon: -108, lat: 45 }),
            season({ name: "Griz Two", school: "UM", lon: -108, lat: 45 }),
            season({ name: "Cat One", school: "MSU", lon: -108, lat: 45 }),
        ]);
        const placed = placeDots(dots, project, radiusOf);
        const griz = placed.find((p) => p.dot.school === "UM");
        const cats = placed.find((p) => p.dot.school === "MSU");
        expect(griz?.r).toBe(4);
        expect(cats?.r).toBe(2);
        expect(griz?.x).toBe(-1080 - 4);
        expect(cats?.x).toBe(-1080 + 2);
        // They touch at the town's real position instead of overlapping.
        expect((cats?.x ?? 0) - (cats?.r ?? 0)).toBe((griz?.x ?? 0) + (griz?.r ?? 0));
    });

    it("does not nudge a dot whose town has only that school", () =>
    {
        const dots = townDots([
            season({ name: "Griz One", school: "UM", lon: -108, lat: 45 }),
            season({ name: "Cat One", school: "MSU", hometown: "Butte", lon: -112, lat: 46 }),
        ]);
        const placed = placeDots(dots, project, radiusOf);
        expect(placed.map((p) => p.x).sort((a, b) => a - b)).toEqual([-1120, -1080]);
    });

    it("leaves out dots that cannot be projected and keeps the order of the rest", () =>
    {
        const dots = townDots([
            season({ name: "A" }), season({ name: "B" }), season({ name: "C", hometown: "Far", lon: -140 }),
        ]);
        const placed = placeDots(dots, project, radiusOf);
        expect(placed.map((p) => p.dot.hometown)).toEqual(["Billings"]);
    });
});

describe("outsideTowns", () =>
{
    it("groups by town, towns A to Z, Griz first then first name", () =>
    {
        const list = outsideTowns([
            season({ name: "Zed Cat", school: "MSU", hometown: "Montreal", state: "QC" }),
            season({ name: "Amy Griz", school: "UM", hometown: "Montreal", state: "QC" }),
            season({ name: "Bob Griz", school: "UM", hometown: "Montreal", state: "QC" }),
            season({ name: "Adama Fall", school: "UM", hometown: "Dakar", state: null, lat: null, lon: null }),
        ]);
        expect(list.map((t) => t.hometown)).toEqual(["Dakar", "Montreal"]);
        expect(list[1]?.players.map((p) => p.name)).toEqual(["Amy Griz", "Bob Griz", "Zed Cat"]);
    });

    it("counts a player once across seasons", () =>
    {
        const list = outsideTowns([
            season({ name: "Amy Griz", year: 2024, hometown: "Montreal", state: "QC" }),
            season({ name: "Amy Griz", year: 2025, hometown: "Montreal", state: "QC" }),
        ]);
        expect(list[0]?.players).toHaveLength(1);
    });

    it("is empty when nobody is outside", () =>
    {
        expect(outsideTowns([])).toEqual([]);
    });
});

describe("legendCounts", () =>
{
    it("shows round numbers up to the biggest dot", () =>
    {
        expect(legendCounts(21)).toEqual([1, 5, 10, 20]);
        expect(legendCounts(8)).toEqual([1, 5]);
        expect(legendCounts(1)).toEqual([1]);
    });
});
