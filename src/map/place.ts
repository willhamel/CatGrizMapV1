// Where the dots go and which players have no dot. Pure: the projection is passed in as a function, so tests
// need no DOM and no D3.

import type { Player, School } from "../data/types";
import { isUsState } from "../data/states";
import { SCHOOL_ORDER, townKey, uniquePlayers } from "../data/group";
import type { TownDot } from "../data/group";

// longitude, latitude to screen x, y; null when the point is not on the map.
export type Project = (lon: number, lat: number) => [number, number] | null;

export type PlacedDot =
{
    dot: TownDot;
    x: number;
    y: number;
    r: number;
};

// One town of players who have no dot (decision 9): Dakar, Melbourne, North Vancouver, Montreal.
export type OutsideTown =
{
    townKey: string;
    hometown: string;
    state: string | null;
    players: { name: string, school: School }[];
};

// A season can be drawn if it is in a US state, has coordinates and the projection puts it on the map.
// Canadian towns sit inside the projection's box, so the state check keeps them off the map on purpose.
export function isOnMap(season: Player, project: Project): boolean
{
    if (!isUsState(season.state) || season.lat === null || season.lon === null)
    {
        return false;
    }
    return project(season.lon, season.lat) !== null;
}

// Splits season rows into the ones that get a dot and the ones that are listed below the map.
export function splitByMap(seasons: readonly Player[], project: Project): { onMap: Player[], outside: Player[] }
{
    const onMap: Player[] = [];
    const outside: Player[] = [];
    for (const season of seasons)
    {
        (isOnMap(season, project) ? onMap : outside).push(season);
    }
    return { onMap, outside };
}

// The smallest and biggest dot radius, in pixels.
export type DotSize = { min: number, max: number };

// The size scale (decision 3, changed in chunk 7b). A 1-player town gets size.min and the biggest dot in the
// whole data set (maxCount) gets size.max; in between the radius grows with the square root of the count, so
// the dots grow slowly and crowded Montana stays tappable. maxCount comes from all the data, so a given radius
// always means the same count.
export function dotRadius(count: number, maxCount: number, size: DotSize): number
{
    if (maxCount <= 1)
    {
        return size.max;
    }
    const share = Math.min(1, Math.max(0, (count - 1) / (maxCount - 1)));
    return size.min + (size.max - size.min) * Math.sqrt(share);
}

// The biggest dot over all the data (every school, every year): the fixed top of the size scale.
export function maxDotCount(dots: readonly TownDot[]): number
{
    return Math.max(1, ...dots.map((dot) => dot.count));
}

// Dots to screen positions. A town with both schools gets its two dots side by side, touching at the town's
// real position: the Griz dot to the left, the Cats dot to the right (decision 2). Dots that cannot be
// projected are left out. The order of `dots` is kept, so the biggest still draw first.
export function placeDots(dots: readonly TownDot[], project: Project, radiusOf: (count: number) => number): PlacedDot[]
{
    const schoolsByTown = new Map<string, Set<School>>();
    for (const dot of dots)
    {
        const schools = schoolsByTown.get(dot.townKey);
        if (schools === undefined)
        {
            schoolsByTown.set(dot.townKey, new Set([dot.school]));
        }
        else
        {
            schools.add(dot.school);
        }
    }

    const placed: PlacedDot[] = [];
    for (const dot of dots)
    {
        const point = project(dot.lon, dot.lat);
        if (point === null)
        {
            continue;
        }
        const r = radiusOf(dot.count);
        const shared = (schoolsByTown.get(dot.townKey)?.size ?? 1) > 1;
        const shift = shared ? (dot.school === "UM" ? -r : r) : 0;
        placed.push({ dot, x: point[0] + shift, y: point[1], r });
    }
    return placed;
}

// The "outside the map" list: towns A to Z, players Griz first, then by first name within each school.
export function outsideTowns(outside: readonly Player[]): OutsideTown[]
{
    const towns = new Map<string, OutsideTown>();
    for (const player of uniquePlayers(outside))
    {
        const key = townKey(player);
        let town = towns.get(key);
        if (town === undefined)
        {
            town = { townKey: key, hometown: player.hometown, state: player.state, players: [] };
            towns.set(key, town);
        }
        town.players.push({ name: player.name, school: player.school });
    }
    for (const town of towns.values())
    {
        town.players.sort((a, b) =>
            SCHOOL_ORDER.indexOf(a.school) - SCHOOL_ORDER.indexOf(b.school) || a.name.localeCompare(b.name, "en"));
    }
    return [...towns.values()].sort((a, b) => a.hometown.localeCompare(b.hometown, "en"));
}

// The sample sizes the legend shows: round numbers up to the biggest dot (1, 5, 10, 20, 50, ...).
export function legendCounts(maxCount: number): number[]
{
    const counts = [1];
    for (const base of [5, 10, 20, 50, 100, 200, 500])
    {
        if (base <= maxCount)
        {
            counts.push(base);
        }
    }
    return counts;
}
