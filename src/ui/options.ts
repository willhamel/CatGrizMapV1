// What the dropdowns offer, and how a dropdown choice becomes a value in Filters. Pure: no DOM.

import type { AllConferenceTeam, Player, School } from "../data/types";
import { POSITION_GROUPS } from "../data/positions";
import type { PositionGroup } from "../data/positions";
import { isUsState, US_STATE_NAMES } from "../data/states";
import { townKey } from "../data/group";

// group: the heading an option sits under in its dropdown (the town dropdown's state names).
export type Option = { value: string, label: string, group?: string };

export const SCHOOL_OPTIONS: readonly Option[] =
[
    { value: "UM", label: "Montana (Griz)" },
    { value: "MSU", label: "Montana State (Cats)" },
];

export const HONOR_OPTIONS: readonly Option[] =
[
    { value: "1st team", label: "1st team" },
    { value: "2nd team", label: "2nd team" },
    { value: "honorable mention", label: "Honorable mention" },
];

export const POSITION_OPTIONS: readonly Option[] = POSITION_GROUPS.map((group) => ({ value: group, label: group }));

// The dropdown value for "Outside the US" (decision 9 is a proposal; Will confirms it after seeing it).
export const OUTSIDE_US = "__outside";

// Every state value in the data that is not a US state: null (Dakar, Melbourne), BC, QC.
export function outsideUsStates(players: readonly Player[]): Set<string | null>
{
    const outside = new Set<string | null>();
    for (const player of players)
    {
        if (!isUsState(player.state))
        {
            outside.add(player.state);
        }
    }
    return outside;
}

// US states that have players, A to Z by name, then "Outside the US" if any player is outside.
export function stateOptions(players: readonly Player[]): Option[]
{
    const codes = new Set<string>();
    for (const player of players)
    {
        if (isUsState(player.state))
        {
            codes.add(player.state);
        }
    }
    const options = [...codes]
        .map((code) => ({ value: code, label: US_STATE_NAMES[code] ?? code }))
        .sort((a, b) => a.label.localeCompare(b.label, "en"));
    if (outsideUsStates(players).size > 0)
    {
        options.push({ value: OUTSIDE_US, label: OUTSIDE_US_LABEL });
    }
    return options;
}

export const OUTSIDE_US_LABEL = "Outside the US";

// The town dropdown (chunk 7b): one choice per town (townKey), under a heading per state. States come in the
// same order as the state dropdown (by name), towns A to Z within each, and towns outside the US last. When
// states are picked (Filters.states, not empty), only their towns are listed.
export function townOptions(players: readonly Player[], states: ReadonlySet<string | null>): Option[]
{
    const usTowns: { stateName: string, option: Option }[] = [];
    const outsideTowns: Option[] = [];
    const seen = new Set<string>();
    for (const player of players)
    {
        const key = townKey(player);
        if (seen.has(key) || (states.size > 0 && !states.has(player.state)))
        {
            continue;
        }
        seen.add(key);
        if (isUsState(player.state))
        {
            const stateName = US_STATE_NAMES[player.state] ?? player.state;
            usTowns.push({ stateName, option: { value: key, label: player.hometown, group: stateName } });
        }
        else
        {
            // Outside the US the heading doesn't say where, so the label carries the province (BC, QC) if any.
            const label = player.state === null ? player.hometown : `${player.hometown}, ${player.state}`;
            outsideTowns.push({ value: key, label, group: OUTSIDE_US_LABEL });
        }
    }
    usTowns.sort((a, b) => a.stateName.localeCompare(b.stateName, "en") || a.option.label.localeCompare(b.option.label, "en"));
    outsideTowns.sort((a, b) => a.label.localeCompare(b.label, "en"));
    return [...usTowns.map((town) => town.option), ...outsideTowns];
}

// The picked towns that are still offered: picked towns whose state is no longer picked are dropped, so no
// hidden filter stays on.
export function keepOffered(choices: ReadonlySet<string>, options: readonly Option[]): Set<string>
{
    const offered = new Set(options.map((option) => option.value));
    return new Set([...choices].filter((choice) => offered.has(choice)));
}

// Dropdown choices to the values Filters.states holds. "Outside the US" stands for null, BC and QC.
export function choicesToStates(choices: ReadonlySet<string>, players: readonly Player[]): Set<string | null>
{
    const states = new Set<string | null>();
    for (const choice of choices)
    {
        if (choice === OUTSIDE_US)
        {
            outsideUsStates(players).forEach((state) => states.add(state));
        }
        else
        {
            states.add(choice);
        }
    }
    return states;
}

// The choices are plain strings; these narrow them back to the filter types (no casts).
export function choicesToSchools(choices: ReadonlySet<string>): Set<School>
{
    const schools = new Set<School>();
    for (const choice of choices)
    {
        if (choice === "UM" || choice === "MSU")
        {
            schools.add(choice);
        }
    }
    return schools;
}

export function choicesToHonors(choices: ReadonlySet<string>): Set<AllConferenceTeam>
{
    const honors = new Set<AllConferenceTeam>();
    for (const choice of choices)
    {
        if (choice === "1st team" || choice === "2nd team" || choice === "honorable mention")
        {
            honors.add(choice);
        }
    }
    return honors;
}

export function choicesToPositionGroups(choices: ReadonlySet<string>): Set<PositionGroup>
{
    return new Set(POSITION_GROUPS.filter((group) => choices.has(group)));
}

// The years in the data, lowest first, for the two range dropdowns.
export function yearsIn(players: readonly Player[]): number[]
{
    return [...new Set(players.map((player) => player.year))].sort((a, b) => a - b);
}

// Moves the other end of the range when one end crosses it, so from is never after to.
export function fixYearRange(from: number, to: number, changed: "from" | "to"): { yearFrom: number, yearTo: number }
{
    if (from <= to)
    {
        return { yearFrom: from, yearTo: to };
    }
    return changed === "from" ? { yearFrom: from, yearTo: from } : { yearFrom: to, yearTo: to };
}
