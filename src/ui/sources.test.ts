import { describe, expect, it } from "vitest";
import raw from "../../public/players.json";
import { ALL_CONFERENCE_LINKS, SEASONS, rosterLinks } from "./sources";

function rosterUrlsInData(): string[]
{
    const urls = new Set<string>();
    for (const row of raw)
    {
        urls.add(row.sourceUrl);
    }
    return [...urls].sort();
}

describe("sources", () =>
{
    it("lists one roster page per school and season", () =>
    {
        expect(rosterLinks()).toHaveLength(SEASONS.length * 2);
    });

    it("lists exactly the roster pages the players' sourceUrl fields point to", () =>
    {
        const listed = rosterLinks().map((link) => link.url).sort();
        expect(listed).toEqual(rosterUrlsInData());
    });

    it("lists one Big Sky release per season, all https and all different", () =>
    {
        expect(ALL_CONFERENCE_LINKS).toHaveLength(SEASONS.length);
        const urls = ALL_CONFERENCE_LINKS.map((link) => link.url);
        expect(new Set(urls).size).toBe(urls.length);
        for (const url of urls)
        {
            expect(url.startsWith("https://bigskyconf.com/")).toBe(true);
        }
    });
});
