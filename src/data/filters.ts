// The map's filters (PLAN.md decisions 5-7). Everything here is pure: no DOM, no state.
//
// Decision 6: filter the season rows, then count each player once. A player shows if any of their seasons
// in the chosen years matches every other filter. This file does the first half (which season rows match);
// group.ts does the second (each player counted once).

import type { AllConferenceTeam, Player, School } from "./types";
import { positionGroup } from "./positions";
import type { PositionGroup } from "./positions";
import { townKey } from "./group";

// An empty set means "no filter": everything passes. Years are inclusive.
export type Filters =
{
    schools: ReadonlySet<School>;
    positionGroups: ReadonlySet<PositionGroup>;
    // US state codes as in the data. null stands for "no state" (Dakar, Melbourne), so the
    // "Outside the US" choice (decision 9, still a proposal) can be built from it in chunk 4.
    states: ReadonlySet<string | null>;
    // Town keys (group.ts townKey: hometown + state). The town dropdown keeps this in step with states: it
    // only offers towns in the picked states and drops picked towns whose state is no longer picked.
    towns: ReadonlySet<string>;
    honors: ReadonlySet<AllConferenceTeam>;
    yearFrom: number;
    yearTo: number;
};

// No filters: every school, group, state and honor, and every year in the data.
export function defaultFilters(players: readonly Player[]): Filters
{
    const years = players.map((player) => player.year);
    return {
        schools: new Set(),
        positionGroups: new Set(),
        states: new Set(),
        towns: new Set(),
        honors: new Set(),
        yearFrom: Math.min(...years),
        yearTo: Math.max(...years),
    };
}

// True if one season row passes every filter.
export function seasonMatches(season: Player, filters: Filters): boolean
{
    if (season.year < filters.yearFrom || season.year > filters.yearTo)
    {
        return false;
    }
    if (filters.schools.size > 0 && !filters.schools.has(season.school))
    {
        return false;
    }
    if (filters.positionGroups.size > 0)
    {
        const group = positionGroup(season.position);
        if (group === undefined || !filters.positionGroups.has(group))
        {
            return false;
        }
    }
    if (filters.states.size > 0 && !filters.states.has(season.state))
    {
        return false;
    }
    if (filters.towns.size > 0 && !filters.towns.has(townKey(season)))
    {
        return false;
    }
    if (filters.honors.size > 0)
    {
        // A season with no honor never matches a chosen honor level.
        if (season.allConference === undefined || !filters.honors.has(season.allConference))
        {
            return false;
        }
    }
    return true;
}

// The season rows that pass every filter. Pass the result to group.ts to count each player once.
export function filterSeasons(seasons: readonly Player[], filters: Filters): Player[]
{
    return seasons.filter((season) => seasonMatches(season, filters));
}
