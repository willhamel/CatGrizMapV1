import { describe, expect, it } from "vitest";
import { loadPlayers } from "./load";
import { season } from "./test-helpers";

function fakeFetch(body: unknown, status = 200): typeof fetch
{
    return async () => new Response(JSON.stringify(body), { status });
}

describe("loadPlayers", () =>
{
    it("returns the players when every row is valid", async () =>
    {
        const result = await loadPlayers("players.json", fakeFetch([season(), season({ name: "Al Test" })]));
        expect(result.ok).toBe(true);
        if (result.ok)
        {
            expect(result.players).toHaveLength(2);
        }
    });

    it("fails with a readable message on a bad row", async () =>
    {
        const result = await loadPlayers("players.json", fakeFetch([season(), { name: "Broken" }]));
        expect(result.ok).toBe(false);
        if (!result.ok)
        {
            expect(result.message).toContain("1 bad row(s)");
            expect(result.message).toContain("row 1:");
        }
    });

    it("fails when the server answers with an error", async () =>
    {
        const result = await loadPlayers("players.json", fakeFetch([], 404));
        expect(result).toEqual({ ok: false, message: "Could not load the player data (the server answered 404)." });
    });

    it("fails when the network is down", async () =>
    {
        const down: typeof fetch = async () => { throw new TypeError("offline"); };
        const result = await loadPlayers("players.json", down);
        expect(result.ok).toBe(false);
    });

    it("fails when the file is not JSON", async () =>
    {
        const notJson: typeof fetch = async () => new Response("<html>", { status: 200 });
        const result = await loadPlayers("players.json", notJson);
        expect(result).toEqual({ ok: false, message: "The player data file is not valid JSON." });
    });

    it("fails when there are no players", async () =>
    {
        const result = await loadPlayers("players.json", fakeFetch([]));
        expect(result.ok).toBe(false);
    });
});
