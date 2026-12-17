import type { Player, School, AllConferenceTeam } from "./types";

export type ParseResult<T> =
    | { ok: true, value: T}
    | { ok: false, error: string };

const stringFields: string[] = ["id", "name", "position", "hometown", "sourceUrl"];

export function parsePlayer(row: unknown): ParseResult<Player>
{
    if (!isDictionary(row))
    {
        return { ok: false, error: "Row must be an object."};
    }

    const stringValues: Record<string, string> = {}
    for (const stringField of stringFields)
    {
        const result = parseString(row, stringField);
        if (!result.ok)
        {
            return { ok: false, error: result.error};
        }
        stringValues[stringField] = result.value;
    }

    const highSchool = parseNullableString(row, "highSchool");
    if (!highSchool.ok)
    {
        return { ok: false, error: highSchool.error};
    }

    const state = parseNullableString(row, "state");
    if (!state.ok)
    {
        return { ok: false, error: state.error};
    }

    if (!("school" in row))
    {
        return { ok: false, error: `Row has no school value.`};
    }
    const school = row.school;
    if (!isSchool(school))
    {
        return { ok: false, error: `${school} is not a valid school value.`};
    }

    if (!("year" in row))
    {
        return { ok: false, error: `Row has no year value.`};
    }
    const year = row.year;
    if (!isYear(year))
    {
        return { ok: false, error: `${year} is not a valid year value.`};
    }

    if (!("lat" in row))
    {
        return { ok: false, error: `Row has no lat value.`};
    }
    const lat = row.lat;
    if (!isLat(lat))
    {
        return { ok: false, error: `${lat} is not a valid lat value.`};
    }

    if (!("lon" in row))
    {
        return { ok: false, error: `Row has no lon value.`};
    }
    const lon = row.lon;
    if (!isLon(lon))
    {
        return { ok: false, error: `${lon} is not a valid lon value.`};
    }

    let player: Player = {
        id: stringValues["id"],
        name: stringValues["name"],
        position: stringValues["position"],
        hometown: stringValues["hometown"],
        highSchool: highSchool.value,
        state: state.value,
        sourceUrl: stringValues["sourceUrl"],
        school: school,
        year: year,
        lat: lat,
        lon: lon
    };

    if (("allConference" in row))
    {
        const allConference = row.allConference;
        if (!isAllConference(allConference))
        {
            return { ok: false, error: `${row.allConference} is not a valid allConference value.`};
        }
        player.allConference = allConference;
    }

    return { ok: true, value: player};
}

export function parseString(row: Record<string, unknown>, fieldName: string): ParseResult<string>
{
    if (!(fieldName in row))
    {
        return { ok: false, error: `Row has no ${fieldName} value.`};
    }

    const value = row[fieldName];

    if (typeof value !== "string")
    {
        return { ok: false, error: `Row's ${fieldName} is not a valid string.`};
    }

    return { ok: true, value: value};
}

// Like parseString, but the field must be present and may be null (e.g. no state for Dakar).
function parseNullableString(row: Record<string, unknown>, fieldName: string): ParseResult<string | null>
{
    if (!(fieldName in row))
    {
        return { ok: false, error: `Row has no ${fieldName} value.`};
    }

    const value = row[fieldName];

    if (typeof value !== "string" && value !== null)
    {
        return { ok: false, error: `Row's ${fieldName} is not a valid string or null.`};
    }

    return { ok: true, value: value};
}

export function parsePlayers(raw: unknown): { players: Player[], errors: string[] }
{
    if (!Array.isArray(raw))
    {
        return { players: [], errors: ["Input must be an array of rows."] };
    }

    const players: Player[] = [];
    const errors: string[] = [];
    raw.forEach((row: unknown, index: number) =>
    {
        const result = parsePlayer(row);
        if (result.ok)
        {
            players.push(result.value);
        }
        else
        {
            errors.push(`row ${index}: ${result.error}`);
        }
    });

    return { players, errors };
}

function isDictionary(value: unknown): value is Record<string, unknown>
{
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSchool(value: unknown): value is School
{
    return value === "MSU" || value === "UM";
}

function isYear(value: unknown): value is number
{
    return typeof value === "number" 
            && Number.isInteger(value)
            && value >= 1963 
            && value <= 2026;
}

function isLat(value: unknown): value is number | null
{
    return (typeof value === "number" && value >= -90 && value <= 90)
            || value === null;
}

function isLon(value: unknown): value is number | null
{
    return (typeof value === "number" && value >= -180 && value <= 180)
            || value === null;
}

function isAllConference(value: unknown): value is AllConferenceTeam
{
    return value === "1st team" 
            || value === "2nd team" 
            || value ==="honorable mention"
}