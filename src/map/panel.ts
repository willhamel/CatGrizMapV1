// The tap panel (decision 8): the players from the tapped town, in a Griz section and a Cats section, each
// grouped by high school, names only. On phones it is a sheet at the bottom of the screen; on wide screens it
// sits beside the map (the layout is in style.css). It closes with its button or with Escape.
//
// The wording is in small pure functions so tests need no DOM; createPanel only builds elements from them.

import type { HighSchoolGroup, SchoolSection, TownPanel } from "../data/group";
import { SCHOOL_COLORS, SCHOOL_LONG_NAMES } from "./dots";

const NO_HIGH_SCHOOL = "High school not listed";

export function townTitle(panel: TownPanel): string
{
    return panel.state === null ? panel.hometown : `${panel.hometown}, ${panel.state}`;
}

export function sectionCount(section: SchoolSection): number
{
    return section.highSchools.reduce((total, group) => total + group.names.length, 0);
}

export function sectionHeading(section: SchoolSection): string
{
    const count = sectionCount(section);
    return `${SCHOOL_LONG_NAMES[section.school]}: ${count} ${count === 1 ? "player" : "players"}`;
}

export function highSchoolHeading(group: HighSchoolGroup): string
{
    return group.highSchool ?? NO_HIGH_SCHOOL;
}

export type PanelView =
{
    element: HTMLElement;
    // Shows a town, or the "tap a dot" hint when given null.
    show: (panel: TownPanel | null) => void;
    // Moves keyboard focus to the panel's heading (used after a tap opens it).
    focus: () => void;
    // Removes the Escape listener; call before the page is rebuilt.
    destroy: () => void;
};

export function createPanel(onClose: () => void): PanelView
{
    const element = document.createElement("aside");
    element.className = "town-panel empty";
    element.setAttribute("aria-label", "Players from the tapped town");

    const hint = document.createElement("p");
    hint.className = "panel-hint";
    hint.textContent = "Tap a dot to see the players from that town.";

    const header = document.createElement("div");
    header.className = "panel-header";
    const title = document.createElement("h2");
    title.className = "panel-title";
    title.tabIndex = -1;
    const close = document.createElement("button");
    close.type = "button";
    close.className = "panel-close";
    close.setAttribute("aria-label", "Close the player list");
    close.textContent = "×";
    close.addEventListener("click", onClose);
    header.append(title, close);

    const body = document.createElement("div");
    body.className = "panel-body";

    element.append(hint, header, body);

    function show(panel: TownPanel | null): void
    {
        element.classList.toggle("empty", panel === null);
        if (panel === null)
        {
            title.textContent = "";
            body.replaceChildren();
            return;
        }
        title.textContent = townTitle(panel);
        body.replaceChildren(...panel.sections.map(renderSection));
    }

    // Escape closes the panel, unless the key was meant for a filter dropdown that is open.
    function onKeyDown(event: KeyboardEvent): void
    {
        if (event.key !== "Escape" || element.classList.contains("empty"))
        {
            return;
        }
        if (event.target instanceof Element && event.target.closest("details.multi") !== null)
        {
            return;
        }
        onClose();
    }
    document.addEventListener("keydown", onKeyDown);

    return {
        element,
        show,
        focus: () => title.focus(),
        destroy: () => document.removeEventListener("keydown", onKeyDown),
    };
}

function renderSection(section: SchoolSection): HTMLElement
{
    const wrapper = document.createElement("section");
    wrapper.className = "panel-section";
    wrapper.dataset["school"] = section.school;

    const heading = document.createElement("h3");
    heading.textContent = sectionHeading(section);
    heading.style.color = SCHOOL_COLORS[section.school];
    wrapper.append(heading);

    for (const group of section.highSchools)
    {
        const groupHeading = document.createElement("h4");
        groupHeading.textContent = highSchoolHeading(group);
        const list = document.createElement("ul");
        for (const name of group.names)
        {
            const item = document.createElement("li");
            item.textContent = name;
            list.append(item);
        }
        wrapper.append(groupHeading, list);
    }
    return wrapper;
}
