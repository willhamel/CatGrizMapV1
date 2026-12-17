// Tests for Lesson 1. Read them to see exactly what your code must do, but don't change them.
import { describe, expect, expectTypeOf, it } from "vitest";
import type { AllConferenceTeam, Player, School } from "./types";
import { isAllConference, playerLabel, schoolName } from "./player-utils";

// These lines are checked by `npm run check`, not by `npm test`.
// They fail to compile until types.ts describes the data exactly.
// FOR TEACHING PURPOSES ONLY: they act as an answer key for your types.ts. Most real apps
// wouldn't write type tests like this.
describe("types", () => {
  it("describe the data", () => {
    expectTypeOf<School>().toEqualTypeOf<"UM" | "MSU">();
    expectTypeOf<AllConferenceTeam>().toEqualTypeOf<"1st team" | "2nd team" | "honorable mention">();
    expectTypeOf<Player["school"]>().toEqualTypeOf<School>();
    expectTypeOf<Player["year"]>().toEqualTypeOf<number>();
    expectTypeOf<Player["lat"]>().toEqualTypeOf<number | null>();
    expectTypeOf<Player["lon"]>().toEqualTypeOf<number | null>();
    expectTypeOf<Player["allConference"]>().toEqualTypeOf<AllConferenceTeam | undefined>();
  });
});

const sam: Player = {
  id: "msu-2024-sam-example",
  name: "Sam Example",
  school: "MSU",
  year: 2024,
  position: "LB",
  hometown: "Billings",
  highSchool: "Skyview",
  state: "MT",
  lat: 45.78,
  lon: -108.5,
  allConference: "1st team",
  sourceUrl: "https://example.com/roster",
};

// No allConference property at all, and no coordinates.
const alex: Player = {
  id: "um-2023-alex-sample",
  name: "Alex Sample",
  school: "UM",
  year: 2023,
  position: "WR",
  hometown: "Calgary",
  highSchool: null,
  state: "AB",
  lat: null,
  lon: null,
  sourceUrl: "https://example.com/roster",
};

describe("schoolName", () => {
  it("names Montana", () => {
    expect(schoolName("UM")).toBe("Montana");
  });

  it("names Montana State", () => {
    expect(schoolName("MSU")).toBe("Montana State");
  });
});

describe("playerLabel", () => {
  it("shows name, position and hometown", () => {
    expect(playerLabel(sam)).toBe("Sam Example (LB) from Billings, MT");
  });

  it("works for a player from outside the US", () => {
    expect(playerLabel(alex)).toBe("Alex Sample (WR) from Calgary, AB");
  });
});

describe("playerLabel without a state", () => {
  it("leaves the state out", () => {
    expect(playerLabel({ ...alex, hometown: "Dakar", state: null })).toBe("Alex Sample (WR) from Dakar");
  });
});

describe("isAllConference", () => {
  it("is true for any honor", () => {
    expect(isAllConference(sam)).toBe(true);
    expect(isAllConference({ ...sam, allConference: "honorable mention" })).toBe(true);
  });

  it("is false when there is no honor", () => {
    expect(isAllConference(alex)).toBe(false);
  });
});
