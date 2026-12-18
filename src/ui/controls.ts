// The page's controls, the app state and the one render(). The state is the current Filters plus the tapped
// town; every change replaces it and calls render(), which redraws the map, the dots, the legend and the list.

import type { Player } from "../data/types";
import { defaultFilters, filterSeasons } from "../data/filters";
import type { Filters } from "../data/filters";
import { townDots, townPanel, uniquePlayers } from "../data/group";
import { createBasemap } from "../map/basemap";
import { dotSizeFor, drawDots, renderLegend } from "../map/dots";
import { renderOutsideList } from "../map/outside-list";
import { createPanel } from "../map/panel";
import { dotRadius, maxDotCount, outsideTowns, placeDots, splitByMap } from "../map/place";
import { createMultiSelect } from "./multiselect";
import
{
    choicesToHonors, choicesToPositionGroups, choicesToSchools, choicesToStates, fixYearRange,
    HONOR_OPTIONS, POSITION_OPTIONS, SCHOOL_OPTIONS, stateOptions, townOptions, yearsIn,
} from "./options";

export type App =
{
    players: readonly Player[];
    filters: Filters;
    // The town whose dot was last tapped; its panel is open while this is set. Null until a dot is tapped.
    selectedTown: string | null;
};

export function startApp(root: HTMLElement, players: readonly Player[]): void
{
    const app: App = { players, filters: defaultFilters(players), selectedTown: null };
    // The size scale is set once from all the data, never from the filtered rows: a size always means one count.
    const maxCount = maxDotCount(townDots(players));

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

    // The town dropdown lists only the picked states' towns. A state change swaps its list, which drops picked
    // towns from states no longer picked, and both go into the filters in one update (one render).
    const townSelect = createMultiSelect("Town", "All", townOptions(players, app.filters.states),
        (choices) => update({ towns: choices }));
    fields.append(
        createMultiSelect("School", "All", SCHOOL_OPTIONS,
            (choices) => update({ schools: choicesToSchools(choices) })).element,
        createMultiSelect("Position", "All", POSITION_OPTIONS,
            (choices) => update({ positionGroups: choicesToPositionGroups(choices) })).element,
        createMultiSelect("State", "All", stateOptions(players), (choices) =>
        {
            const states = choicesToStates(choices, players);
            update({ states, towns: townSelect.setOptions(townOptions(players, states)) });
        }).element,
        townSelect.element,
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
        basemap.destroy();
        tapPanel.destroy();
        root.replaceChildren();
        startApp(root, players);
    });
    fields.append(reset);

    const mapBox = document.createElement("div");
    mapBox.className = "map-box";
    const legend = document.createElement("div");
    legend.className = "legend";
    const outside = document.createElement("section");
    outside.className = "outside";

    // Closing (the button or Escape) clears the tapped town and puts keyboard focus back on its dot.
    const tapPanel = createPanel(() =>
    {
        const dot = basemap.dotLayer.querySelector<SVGGElement>("g.dot.selected");
        app.selectedTown = null;
        render();
        dot?.focus();
    });
    // The panel sits beside the map on wide screens and becomes a sheet at the bottom on phones.
    const mapArea = document.createElement("div");
    mapArea.className = "map-area";
    mapArea.append(mapBox, tapPanel.element);

    // The map measures its box, so the box must be on the page before it is created.
    root.append(panel, results, mapArea, legend, outside);
    const basemap = createBasemap(mapBox, () => render());
    render();

    // The one render(): everything on the page that depends on the filters is redrawn from app.filters.
    function render(): void
    {
        const seasons = filterSeasons(app.players, app.filters);
        basemap.showStates(app.filters.states);

        // The panel follows the filters. If none of the tapped town's players match any more, it closes.
        const panelData = app.selectedTown === null ? null : townPanel(seasons, app.selectedTown);
        if (panelData === null)
        {
            app.selectedTown = null;
        }
        tapPanel.show(panelData);
        root.classList.toggle("panel-open", panelData !== null);

        const size = dotSizeFor(basemap.width());
        const radiusOf = (count: number): number => dotRadius(count, maxCount, size);
        const { onMap, outside: offMap } = splitByMap(seasons, basemap.project);
        const dots = townDots(onMap);
        drawDots(basemap.dotLayer, placeDots(dots, basemap.project, radiusOf),
            {
                selectedTown: app.selectedTown,
                onTap: (placed) =>
                {
                    app.selectedTown = placed.dot.townKey;
                    render();
                    tapPanel.focus();
                },
            });
        renderLegend(legend, maxCount, radiusOf);
        const outsideList = outsideTowns(offMap);
        renderOutsideList(outside, outsideList);

        const matching = uniquePlayers(seasons).length;
        const towns = new Set(dots.map((dot) => dot.townKey)).size;
        const listed = outsideList.reduce((total, town) => total + town.players.length, 0);
        results.textContent = `${matching} ${matching === 1 ? "player" : "players"} from ${towns} mapped ${towns === 1 ? "town" : "towns"}`
            + (listed > 0 ? `; ${listed} listed below the map.` : ".");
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
