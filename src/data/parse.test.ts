// Tests for Lesson 2. Read them to see exactly what your code must do, but don't change them
// (adding your own tests at the bottom is encouraged).
import { describe, expect, it } from "vitest";
import { parsePlayer, parsePlayers } from "./parse";

const valid = {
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

// Returns the error message, failing the test if parsing succeeded.
function errorFor(raw: unknown): string
{
  const result = parsePlayer(raw);
  if (result.ok)
  {
    throw new Error(`expected a parse error, but it parsed: ${JSON.stringify(raw)}`);
  }
  return result.error;
}

describe("parsePlayer: good rows", () => {
  it("accepts a complete record", () => {
    const result = parsePlayer(valid);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual(valid);
    }
  });

  it("accepts a record with no allConference property", () => {
    const { allConference: _unused, ...noHonor } = valid;
    const result = parsePlayer(noHonor);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).not.toHaveProperty("allConference");
    }
  });

  it("accepts null coordinates", () => {
    expect(parsePlayer({ ...valid, lat: null, lon: null }).ok).toBe(true);
  });

  it("accepts a null state and a null highSchool", () => {
    const result = parsePlayer({ ...valid, state: null, highSchool: null });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.state).toBeNull();
      expect(result.value.highSchool).toBeNull();
    }
  });

  it("drops properties that aren't part of Player", () => {
    const result = parsePlayer({ ...valid, notes: "from ChatGPT" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).not.toHaveProperty("notes");
    }
  });
});

describe("parsePlayer: bad rows", () => {
  it("rejects things that aren't objects", () => {
    for (const raw of [null, undefined, "Sam", 42, true]) {
      expect(parsePlayer(raw).ok).toBe(false);
    }
  });

  it("rejects an array", () => {
    expect(parsePlayer([valid]).ok).toBe(false);
  });

  it("rejects a missing name", () => {
    const { name: _unused, ...noName } = valid;
    expect(errorFor(noName)).toContain("name");
  });

  it("rejects an unknown school", () => {
    expect(errorFor({ ...valid, school: "Montana" })).toContain("school");
  });

  it("rejects a year written as text", () => {
    expect(errorFor({ ...valid, year: "2024" })).toContain("year");
  });

  it("rejects a year that isn't a whole number", () => {
    expect(errorFor({ ...valid, year: 2024.5 })).toContain("year");
  });

  it("rejects coordinates written as text", () => {
    expect(errorFor({ ...valid, lat: "45.78" })).toContain("lat");
    expect(errorFor({ ...valid, lon: "-108.5" })).toContain("lon");
  });

  it("rejects missing coordinates (they must be present, even if null)", () => {
    const { lat: _unused, ...noLat } = valid;
    expect(errorFor(noLat)).toContain("lat");
  });

  it("rejects an unknown all-conference honor", () => {
    expect(errorFor({ ...valid, allConference: "third team" })).toContain("allConference");
  });

  it("rejects a null all-conference honor (leave the property out instead)", () => {
    expect(errorFor({ ...valid, allConference: null })).toContain("allConference");
  });

  it("rejects a missing or non-string highSchool or state", () => {
    const { highSchool: _h, ...noHighSchool } = valid;
    expect(errorFor(noHighSchool)).toContain("highSchool");
    expect(errorFor({ ...valid, state: 5 })).toContain("state");
    const { state: _s, ...noState } = valid;
    expect(errorFor(noState)).toContain("state");
  });

  it("rejects a missing sourceUrl", () => {
    const { sourceUrl: _unused, ...noSource } = valid;
    expect(errorFor(noSource)).toContain("sourceUrl");
  });
});

describe("parsePlayers", () => {
  it("rejects input that isn't an array", () => {
    const { players, errors } = parsePlayers({ players: [valid] });
    expect(players).toEqual([]);
    expect(errors).toHaveLength(1);
  });

  it("keeps good rows and reports bad ones by index", () => {
    const { players, errors } = parsePlayers([
      valid,
      { ...valid, year: "2024" },
      { ...valid, id: "um-2023-alex-sample", school: "UM" },
      { ...valid, school: "Montana" },
    ]);
    expect(players.map((p) => p.id)).toEqual(["msu-2024-sam-example", "um-2023-alex-sample"]);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toMatch(/^row 1:/);
    expect(errors[0]).toContain("year");
    expect(errors[1]).toMatch(/^row 3:/);
    expect(errors[1]).toContain("school");
  });

  it("reports a non-object row with its index", () => {
    const { players, errors } = parsePlayers([valid, null]);
    expect(players).toHaveLength(1);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^row 1:/);
  });

  it("handles an empty array", () => {
    expect(parsePlayers([])).toEqual({ players: [], errors: [] });
  });
});
