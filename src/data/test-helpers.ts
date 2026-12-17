// Builds season rows for tests. Only test files import this.

import type { Player } from "./types";

// A Billings Griz linebacker in 2024. Override any field; id is built from school, year and name.
export function season(overrides: Partial<Player> = {}): Player
{
    const base: Player =
    {
        id: "",
        name: "Sam Example",
        position: "LB",
        hometown: "Billings",
        highSchool: "West",
        state: "MT",
        year: 2024,
        sourceUrl: "https://gogriz.com/sports/football/roster/2024",
        school: "UM",
        lat: 45.7833,
        lon: -108.5007,
    };
    const player: Player = { ...base, ...overrides };
    if (player.id === "")
    {
        const slug = player.name.toLowerCase().replaceAll(" ", "-");
        player.id = `${player.school.toLowerCase()}-${player.year}-${slug}`;
    }
    return player;
}

// One row per year for the same player.
export function seasons(years: readonly number[], overrides: Partial<Player> = {}): Player[]
{
    return years.map((year) => season({ ...overrides, year }));
}
