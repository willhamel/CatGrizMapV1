import type { Player, School } from "./types";
// Lesson 1, task 2: your first typed functions.
// See learn/lessons/01-model-a-player.md.
//
// Export three functions from this file:
//   schoolName(school)       - "UM" -> "Montana", "MSU" -> "Montana State"
//   playerLabel(player)      - "Sam Example (LB) from Billings, MT"
//   isAllConference(player)  - true if the player has any all-conference honor
export function schoolName(school: School): string
{
    if (school === "MSU")
    {
        return "Montana State";
    }
    else if (school === "UM")
    {
        return "Montana";
    }
    else
    {
        throw new Error(`Unknown school: ${school}`);
    }
}

export function playerLabel(player: Player): string
{
    if (player.state === null)
    {
        return `${player.name} (${player.position}) from ${player.hometown}`;
    }
    return `${player.name} (${player.position}) from ${player.hometown}, ${player.state}`;
}

export function isAllConference(player: Player): boolean
{
    return player.allConference !== undefined;
}