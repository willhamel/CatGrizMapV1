// The page's Sources section. The links are plain data so a test can check them against players.json.

export type SourceLink =
{
    readonly label: string;
    readonly url: string;
};

export const SEASONS: readonly number[] = [2023, 2024, 2025, 2026];

export function rosterLinks(): SourceLink[]
{
    const links: SourceLink[] = [];
    for (const year of SEASONS)
    {
        links.push({ label: `Montana ${year} roster`, url: `https://gogriz.com/sports/football/roster/${year}` });
        links.push({ label: `Montana State ${year} roster`, url: `https://msubobcats.com/sports/football/roster/${year}` });
    }
    return links;
}

// Big Sky Conference all-conference releases, one per season.
export const ALL_CONFERENCE_LINKS: readonly SourceLink[] = [
    {
        label: "2023 all-conference teams",
        url: "https://bigskyconf.com/news/2023/11/21/football-montana-leads-the-way-for-bigskyfb-all-conference-teams.aspx",
    },
    {
        label: "2024 postseason honors",
        url: "https://bigskyconf.com/news/2024/11/27/football-montana-state-headlines-bigskyfb-postseason-honors.aspx",
    },
    {
        label: "2025 postseason honors",
        url: "https://bigskyconf.com/news/2025/11/26/football-treasure-state-headlines-2025-bigskyfb-postseason-honors.aspx",
    },
    {
        label: "2026 awards and all-conference teams",
        url: "https://bigskyconf.com/news/2026/11/25/big-sky-announces-2026-football-individual-awards-and-all-conference-teams.aspx",
    },
];

export const OPENSTREETMAP_URL = "https://www.openstreetmap.org/copyright";
export const GAZETTEER_URL = "https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html";

function linkList(links: readonly SourceLink[]): HTMLUListElement
{
    const list = document.createElement("ul");
    for (const link of links)
    {
        const item = document.createElement("li");
        const anchor = document.createElement("a");
        anchor.href = link.url;
        anchor.textContent = link.label;
        item.append(anchor);
        list.append(item);
    }
    return list;
}

function paragraph(text: string, link: SourceLink): HTMLParagraphElement
{
    const element = document.createElement("p");
    const anchor = document.createElement("a");
    anchor.href = link.url;
    anchor.textContent = link.label;
    element.append(`${text} `, anchor, ".");
    return element;
}

export function createSources(): HTMLElement
{
    const section = document.createElement("section");
    section.className = "sources";
    section.setAttribute("aria-labelledby", "sources-heading");

    const heading = document.createElement("h2");
    heading.id = "sources-heading";
    heading.textContent = "Sources";

    const rosters = document.createElement("h3");
    rosters.textContent = "Rosters (who is on the map, and their hometowns)";
    const conference = document.createElement("h3");
    conference.textContent = "Big Sky all-conference releases";
    const places = document.createElement("h3");
    places.textContent = "Places";

    section.append(
        heading,
        rosters,
        linkList(rosterLinks()),
        conference,
        linkList(ALL_CONFERENCE_LINKS),
        places,
        paragraph("Coordinates © OpenStreetMap contributors:", { label: "openstreetmap.org/copyright", url: OPENSTREETMAP_URL }),
        paragraph(
            "Each town's coordinates were checked against the U.S. Census Bureau's 2026 Gazetteer places file:",
            { label: "Census Gazetteer files", url: GAZETTEER_URL },
        ),
    );
    return section;
}
