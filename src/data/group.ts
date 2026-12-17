// Grouping for the dots and the tap panel. Input is season rows, usually the output of filterSeasons.
//
// One player across seasons (PLAN.md "The data"): the same name at the same school is one player, so each
// player is counted once however many seasons match. Kade Cutler (MSU 2023, UM 2024-26) counts once for
// each school. A player's hometown, state and high school never change between seasons (the data step
// checks this), so any one of their rows can stand for them.

import type { Player, School } from "./types";

// Griz first, Cats second, everywhere both appear (decision 2: Griz left, Cats right).
export const SCHOOL_ORDER: readonly School[] = ["UM", "MSU"];

// One dot: a town's players from one school.
export type TownDot =
{
    townKey: string;
    hometown: string;
    state: string | null;
    lat: number;
    lon: number;
    school: School;
    count: number;
};

export type HighSchoolGroup =
{
    highSchool: string | null;
    names: string[];
};

export type SchoolSection =
{
    school: School;
    highSchools: HighSchoolGroup[];
};

export type TownPanel =
{
    townKey: string;
    hometown: string;
    state: string | null;
    sections: SchoolSection[];
};

// Identifies one player across seasons.
export function playerKey(player: Player): string
{
    return `${player.school}|${player.name}`;
}

// Identifies one town. The state is part of it, since town names repeat across states.
export function townKey(player: Player): string
{
    return `${player.hometown}|${player.state ?? ""}`;
}

// One row per player: the first matching season of each.
export function uniquePlayers(seasons: readonly Player[]): Player[]
{
    const byKey = new Map<string, Player>();
    for (const season of seasons)
    {
        const key = playerKey(season);
        if (!byKey.has(key))
        {
            byKey.set(key, season);
        }
    }
    return [...byKey.values()];
}

// One dot per town per school, counting each player once. Players without coordinates get no dot
// (they are listed below the map instead). Biggest dots come first, so smaller ones draw on top.
export function townDots(seasons: readonly Player[]): TownDot[]
{
    const dots = new Map<string, TownDot>();
    for (const player of uniquePlayers(seasons))
    {
        if (player.lat === null || player.lon === null)
        {
            continue;
        }
        const town = townKey(player);
        const key = `${town}|${player.school}`;
        const dot = dots.get(key);
        if (dot === undefined)
        {
            dots.set(key, {
                townKey: town,
                hometown: player.hometown,
                state: player.state,
                lat: player.lat,
                lon: player.lon,
                school: player.school,
                count: 1,
            });
        }
        else
        {
            dot.count += 1;
        }
    }
    return [...dots.values()].sort((a, b) =>
        b.count - a.count
        || compareText(a.townKey, b.townKey)
        || SCHOOL_ORDER.indexOf(a.school) - SCHOOL_ORDER.indexOf(b.school));
}

// The tap panel for one town (decision 8): a Griz section then a Cats section, each grouped by high
// school, each group's names sorted by first name. A school with no players from the town has no
// section. Returns null if no player matches the town.
export function townPanel(seasons: readonly Player[], town: string): TownPanel | null
{
    const players = uniquePlayers(seasons).filter((player) => townKey(player) === town);
    const first = players[0];
    if (first === undefined)
    {
        return null;
    }

    const sections: SchoolSection[] = [];
    for (const school of SCHOOL_ORDER)
    {
        const byHighSchool = new Map<string | null, string[]>();
        for (const player of players)
        {
            if (player.school !== school)
            {
                continue;
            }
            const names = byHighSchool.get(player.highSchool);
            if (names === undefined)
            {
                byHighSchool.set(player.highSchool, [player.name]);
            }
            else
            {
                names.push(player.name);
            }
        }
        if (byHighSchool.size === 0)
        {
            continue;
        }

        const highSchools: HighSchoolGroup[] = [...byHighSchool.entries()]
            .map(([highSchool, names]) => ({ highSchool, names: names.sort(compareText) }))
            .sort(compareHighSchools);
        sections.push({ school, highSchools });
    }

    return { townKey: town, hometown: first.hometown, state: first.state, sections };
}

// Names are "First Last", so sorting the whole name sorts by first name, then last name.
function compareText(a: string, b: string): number
{
    return a.localeCompare(b, "en");
}

// Alphabetical by high school; a missing high school goes last.
function compareHighSchools(a: HighSchoolGroup, b: HighSchoolGroup): number
{
    if (a.highSchool === b.highSchool)
    {
        return 0;
    }
    if (a.highSchool === null)
    {
        return 1;
    }
    if (b.highSchool === null)
    {
        return -1;
    }
    return compareText(a.highSchool, b.highSchool);
}
