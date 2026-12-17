// Loads public/players.json and checks every row with parsePlayers. Data accuracy comes first, so one bad
// row fails the whole load with a readable message instead of quietly dropping a player.

import type { Player } from "./types";
import { parsePlayers } from "./parse";

export type LoadResult =
    | { ok: true, players: Player[] }
    | { ok: false, message: string };

const MAX_ERRORS_SHOWN = 5;

// fetchFn is a parameter so tests can pass a fake; the page uses the real fetch.
export async function loadPlayers(url: string, fetchFn: typeof fetch = fetch): Promise<LoadResult>
{
    let response: Response;
    try
    {
        response = await fetchFn(url);
    }
    catch
    {
        return { ok: false, message: "Could not reach the player data. Check your connection and reload the page." };
    }
    if (!response.ok)
    {
        return { ok: false, message: `Could not load the player data (the server answered ${response.status}).` };
    }

    let raw: unknown;
    try
    {
        raw = await response.json();
    }
    catch
    {
        return { ok: false, message: "The player data file is not valid JSON." };
    }

    const { players, errors } = parsePlayers(raw);
    if (errors.length > 0)
    {
        const shown = errors.slice(0, MAX_ERRORS_SHOWN).join("; ");
        const more = errors.length > MAX_ERRORS_SHOWN ? ` (and ${errors.length - MAX_ERRORS_SHOWN} more)` : "";
        return { ok: false, message: `The player data has ${errors.length} bad row(s): ${shown}${more}.` };
    }
    if (players.length === 0)
    {
        return { ok: false, message: "The player data file has no players." };
    }
    return { ok: true, players };
}
