// Checks the real public/players.json, as written by scripts/build_players.py.
// If this fails after the data changes, rerun the script and read its errors first.

import { describe, expect, it } from "vitest";
import raw from "../../public/players.json";
import { parsePlayers } from "./parse";
import { positionGroup } from "./positions";
import { townKey } from "./group";
import { townOptions } from "../ui/options";

describe("public/players.json", () =>
{
    const { players, errors } = parsePlayers(raw);

    it("parses with zero errors", () =>
    {
        expect(errors).toEqual([]);
        expect(players).toHaveLength(872);
    });

    it("has a position group for every position code", () =>
    {
        const unknown = players.filter((p) => positionGroup(p.position) === undefined).map((p) => p.id);
        expect(unknown).toEqual([]);
    });

    it("has the fixes applied", () =>
    {
        expect(players.filter((p) => p.highSchool?.endsWith(" HS"))).toEqual([]);
        expect(players.filter((p) => p.hometown.includes("’"))).toEqual([]);
        expect(players.filter((p) => p.state === null).map((p) => p.hometown).sort()).toEqual(["Dakar", "Melbourne"]);
        const davis = new Set(players.filter((p) => p.name === "Julius Davis").map((p) => p.highSchool));
        expect(davis).toEqual(new Set(["Menomonee Falls"]));
    });

    it("leaves out Marcus Evans in 2024 (not on the official online roster)", () =>
    {
        const evans = players.filter((p) => p.name === "Marcus Evans").map((p) => `${p.school} ${p.year}`);
        expect(evans).toEqual(["UM 2023"]);
    });

    it("offers every town once in the town dropdown, with the 4 outside the US last", () =>
    {
        const options = townOptions(players, new Set());
        expect(options).toHaveLength(new Set(players.map(townKey)).size);
        expect(options.slice(-4).every((option) => option.group === "Outside the US")).toBe(true);
        expect(options[0]?.group).toBe("Alaska");
    });
});
