import { describe, expect, it } from "vitest";
import { POSITION_CODES, POSITION_GROUPS, positionGroup } from "./positions";

// Every code in players_2023_2026_high_schools_final.csv (checked 2026-12-16).
const codesInData = [
    "ATH", "C", "C/OG", "CB", "DB", "DE", "DL", "DT", "FB", "K", "K/P", "KP", "LB", "LS", "OG", "OG/C", "OL",
    "OT", "OT/OG", "P", "P/K", "P/KO", "PK", "QB", "RB", "S", "S/N", "TE", "TE/FB", "WR",
];

describe("positionGroup", () =>
{
    it("knows every code in the data", () =>
    {
        const unknown = codesInData.filter((code) => positionGroup(code) === undefined);
        expect(unknown).toEqual([]);
    });

    it("puts combined and less common codes in the plan's groups", () =>
    {
        expect(positionGroup("FB")).toBe("RB");
        expect(positionGroup("TE/FB")).toBe("TE");
        expect(positionGroup("C/OG")).toBe("OL");
        expect(positionGroup("OT/OG")).toBe("OL");
        expect(positionGroup("DE")).toBe("DL");
        expect(positionGroup("S/N")).toBe("DB");
        expect(positionGroup("CB")).toBe("DB");
        expect(positionGroup("LS")).toBe("Specialists");
        expect(positionGroup("P/KO")).toBe("Specialists");
        expect(positionGroup("ATH")).toBe("Athlete");
    });

    it("returns undefined for an unknown code, and matches case exactly", () =>
    {
        expect(positionGroup("XX")).toBeUndefined();
        expect(positionGroup("ol")).toBeUndefined();
        expect(positionGroup("")).toBeUndefined();
    });
});

describe("POSITION_CODES", () =>
{
    it("lists the groups in dropdown order", () =>
    {
        expect(Object.keys(POSITION_CODES)).toEqual([...POSITION_GROUPS]);
    });

    it("puts no code in two groups", () =>
    {
        const all = POSITION_GROUPS.flatMap((group) => POSITION_CODES[group]);
        expect(new Set(all).size).toBe(all.length);
    });
});
