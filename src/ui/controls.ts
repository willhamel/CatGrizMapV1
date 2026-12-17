// The page's controls, the app state and the one render(). The state is just the current Filters; every
// control change replaces it and calls render(). Chunk 5 adds the map to render(); for now it shows counts.

import type { Player } from "../data/types";
import { defaultFilters, filterSeasons } from "../data/filters";
import type { Filters } from "../data/filters";
import { townDots, uniquePlayers } from "../data/group";
import { createMultiSelect } from "./multiselect";
import
{
    choicesToHonors, choicesToPositionGroups, choicesToSchools, choicesToStates, fixYearRange,
    HONOR_OPTIONS, POSITION_OPTIONS, SCHOOL_OPTIONS, stateOptions, yearsIn,
} from "./options";

export type App =
{
    players: readonly Player[];
    filters: Filters;
};

export function startApp(root: HTMLElement, players: readonly Player[]): void
{
    const app: App = { players, filters: defaultFilters(players) };

    // Phone layout: the filters live in a <details> that starts closed on a narrow screen and open on a wide one.
    const panel = document.createElement("details");
    panel.className = "filters";
    panel.open = !window.matchMedia("(max-width: 640px)").matches;
    const panelSummary = document.createElement("summary");
    panelSummary.textContent = "Filters";
    const fields = document.createElement("div");
    fields.className = "filter-fields";
    panel.append(panelSummary, fields);

    const results = document.createElement("div");
    results.className = "results";
    results.setAttribute("aria-live", "polite");

    function update(change: Partial<Filters>): void
    {
        app.filters = { ...app.filters, ...change };
        render();
    }

    fields.append(
        createMultiSelect("School", "All", SCHOOL_OPTIONS,
            (choices) => update({ schools: choicesToSchools(choices) })).element,
        createMultiSelect("Position", "All", POSITION_OPTIONS,
            (choices) => update({ positionGroups: choicesToPositionGroups(choices) })).element,
        createMultiSelect("State", "All", stateOptions(players),
            (choices) => update({ states: choicesToStates(choices, players) })).element,
        createMultiSelect("All-conference", "All", HONOR_OPTIONS,
            (choices) => update({ honors: choicesToHonors(choices) })).element,
    );

    const years = yearsIn(players);
    const fromSelect = createYearSelect("From", years, app.filters.yearFrom);
    const toSelect = createYearSelect("To", years, app.filters.yearTo);
    function onYearChange(changed: "from" | "to"): void
    {
        const range = fixYearRange(Number(fromSelect.select.value), Number(toSelect.select.value), changed);
        fromSelect.select.value = String(range.yearFrom);
        toSelect.select.value = String(range.yearTo);
        update(range);
    }
    fromSelect.select.addEventListener("change", () => onYearChange("from"));
    toSelect.select.addEventListener("change", () => onYearChange("to"));
    fields.append(fromSelect.element, toSelect.element);

    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "reset";
    reset.textContent = "Reset filters";
    reset.addEventListener("click", () =>
    {
        // Simplest correct reset: rebuild the whole app from scratch.
        root.replaceChildren();
        startApp(root, players);
    });
    fields.append(reset);

    root.append(panel, results);
    render();

    // The one render(): everything on the page that depends on the filters is redrawn from app.filters.
    function render(): void
    {
        const seasons = filterSeasons(app.players, app.filters);
        const matching = uniquePlayers(seasons).length;
        const towns = new Set(townDots(seasons).map((dot) => dot.townKey)).size;
        results.textContent = `${matching} players from ${towns} mapped towns.`;
    }
}

function createYearSelect(label: string, years: readonly number[], selected: number): { element: HTMLElement, select: HTMLSelectElement }
{
    const wrapper = document.createElement("label");
    wrapper.className = "field year";
    const select = document.createElement("select");
    select.setAttribute("aria-label", `${label} year`);
    for (const year of years)
    {
        const option = document.createElement("option");
        option.value = String(year);
        option.textContent = String(year);
        select.append(option);
    }
    select.value = String(selected);
    wrapper.append(document.createTextNode(`${label} `), select);
    return { element: wrapper, select };
}
