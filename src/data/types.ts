// Lesson 1, task 1: describe a player record.
// See learn/lessons/01-model-a-player.md for the data and the rules.
//
// Export three types from this file:
//   School             - the two school codes
//   AllConferenceTeam  - the three all-conference honor levels
//   Player             - one player on one season's roster
export type School = "MSU" | "UM";

export type AllConferenceTeam = "1st team" | "2nd team" | "honorable mention";

export type Player = 
{
    id: string;
    name: string;
    position: string;
    hometown: string;
    highSchool: string | null;
    state: string | null;
    year: number;
    sourceUrl: string;
    school: School;
    lat: number | null;
    lon: number | null;
    allConference?: AllConferenceTeam;
}