import { describe, expect, it } from "vitest";
import { townPanel } from "../data/group";
import type { SchoolSection } from "../data/group";
import { season } from "../data/test-helpers";
import { highSchoolHeading, sectionCount, sectionHeading, townTitle } from "./panel";

describe("tap panel wording", () =>
{
    const rows = [
        season({ name: "Zed Zane", school: "UM", highSchool: "Billings West" }),
        season({ name: "Abe Adams", school: "UM", highSchool: "Billings West" }),
        season({ name: "Cal Cox", school: "UM", highSchool: "Billings Senior" }),
        season({ name: "Bo Burns", school: "MSU", highSchool: null }),
    ];

    function sectionOf(index: number): SchoolSection
    {
        const section = townPanel(rows, "Billings|MT")?.sections[index];
        if (section === undefined)
        {
            throw new Error(`no section ${index}`);
        }
        return section;
    }

    it("titles the town with its state", () =>
    {
        const panel = townPanel(rows, "Billings|MT");
        if (panel === null)
        {
            throw new Error("no panel");
        }
        expect(townTitle(panel)).toBe("Billings, MT");
    });

    it("leaves the state out when there is none", () =>
    {
        expect(townTitle({ townKey: "Dakar|", hometown: "Dakar", state: null, sections: [] })).toBe("Dakar");
    });

    it("counts a section's players across its high schools", () =>
    {
        expect(sectionCount(sectionOf(0))).toBe(3);
        expect(sectionHeading(sectionOf(0))).toBe("Montana (Griz): 3 players");
    });

    it("says player, not players, for one", () =>
    {
        expect(sectionHeading(sectionOf(1))).toBe("Montana State (Cats): 1 player");
    });

    it("names a missing high school", () =>
    {
        expect(highSchoolHeading({ highSchool: null, names: ["Bo Burns"] })).toBe("High school not listed");
        expect(highSchoolHeading({ highSchool: "Billings West", names: [] })).toBe("Billings West");
    });

    it("lists the Griz section first, high schools A to Z, names by first name", () =>
    {
        const um = sectionOf(0);
        expect(um.school).toBe("UM");
        expect(um.highSchools.map(highSchoolHeading)).toEqual(["Billings Senior", "Billings West"]);
        expect(um.highSchools[1]?.names).toEqual(["Abe Adams", "Zed Zane"]);
    });
});
