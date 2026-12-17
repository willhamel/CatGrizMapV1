// What the dropdowns offer, and how a dropdown choice becomes a value in Filters. Pure: no DOM.

import type { AllConferenceTeam, Player, School } from "../data/types";
import { POSITION_GROUPS } from "../data/positions";
import type { PositionGroup } from "../data/positions";

export type Option = { value: string, label: string };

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

const US_STATE_NAMES: Readonly<Record<string, string>> =
{
    AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
    CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii",
    ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
    ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
    MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
    NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
    OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
    TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
    WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

function isUsState(state: string | null): state is string
{
    return state !== null && Object.hasOwn(US_STATE_NAMES, state);
}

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
        options.push({ value: OUTSIDE_US, label: "Outside the US" });
    }
    return options;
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
