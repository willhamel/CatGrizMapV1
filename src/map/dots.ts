// Draws the dots (decisions 2-4) and the size legend. One <g> per dot with two circles: a see-through tap area
// that is bigger than the dot, and the visible dot. Taps only, never hover. The data join keys each dot by
// town and school, so a filter change updates the dots that stay instead of rebuilding them all.

import { select } from "d3";
import { SCHOOL_ORDER } from "../data/group";
import type { School } from "../data/types";
import { legendCounts } from "./place";
import type { DotSize, PlacedDot } from "./place";

export const SCHOOL_COLORS: Readonly<Record<School, string>> =
{
    UM: "#7a1c3b",
    MSU: "#1f5fbf",
};

export const SCHOOL_NAMES: Readonly<Record<School, string>> =
{
    UM: "Griz",
    MSU: "Cats",
};

export const SCHOOL_LONG_NAMES: Readonly<Record<School, string>> =
{
    UM: "Montana (Griz)",
    MSU: "Montana State (Cats)",
};

// Tap areas: at least 44 px across for a finger, a smaller floor for a mouse.
const FINGER_TAP_RADIUS = 22;
const MOUSE_TAP_RADIUS = 12;

// The smallest and biggest dot radius (chunk 7b). A phone gets smaller dots so they don't swallow the map.
export function dotSizeFor(mapWidth: number): DotSize
{
    return mapWidth <= 640 ? { min: 4, max: 11 } : { min: 5, max: 16 };
}

function dotKey(placed: PlacedDot): string
{
    return `${placed.dot.townKey}|${placed.dot.school}`;
}

export function dotLabel(placed: PlacedDot): string
{
    const { dot } = placed;
    const place = dot.state === null ? dot.hometown : `${dot.hometown}, ${dot.state}`;
    return `${place}: ${dot.count} ${SCHOOL_NAMES[dot.school]} ${dot.count === 1 ? "player" : "players"}`;
}

export type DrawOptions =
{
    selectedTown: string | null;
    onTap: (placed: PlacedDot) => void;
};

export function drawDots(layer: SVGGElement, placed: readonly PlacedDot[], options: DrawOptions): void
{
    const minTap = window.matchMedia("(pointer: coarse)").matches ? FINGER_TAP_RADIUS : MOUSE_TAP_RADIUS;

    const groups = select(layer)
        .selectAll<SVGGElement, PlacedDot>("g.dot")
        .data(placed, dotKey)
        .join((enter) =>
        {
            const group = enter.append("g").attr("class", "dot");
            group.append("circle").attr("class", "tap-area");
            group.append("circle").attr("class", "mark");
            return group;
        });

    groups
        .attr("transform", (d) => `translate(${d.x},${d.y})`)
        .attr("data-school", (d) => d.dot.school)
        // A dot is a button for the keyboard: Tab reaches it, Enter or Space taps it.
        .attr("role", "button")
        .attr("tabindex", 0)
        .attr("aria-label", dotLabel)
        .attr("aria-pressed", (d) => String(d.dot.townKey === options.selectedTown))
        .classed("selected", (d) => d.dot.townKey === options.selectedTown)
        .on("click", (_event, d) => options.onTap(d))
        .on("keydown", (event: KeyboardEvent, d) =>
        {
            if (event.key === "Enter" || event.key === " ")
            {
                event.preventDefault();
                options.onTap(d);
            }
        })
        .order();

    groups.select<SVGCircleElement>("circle.tap-area").attr("r", (d) => Math.max(d.r + 6, minTap));
    groups.select<SVGCircleElement>("circle.mark").attr("r", (d) => d.r).attr("fill", (d) => SCHOOL_COLORS[d.dot.school]);
}

// The legend: what the two colors mean and what a few dot sizes count. The sizes come from the same
// radiusOf as the map, so the legend can never disagree with the dots.
export function renderLegend(container: HTMLElement, maxCount: number, radiusOf: (count: number) => number): void
{
    const counts = legendCounts(maxCount);
    const radii = counts.map(radiusOf);
    const sizeHeight = 2 * Math.max(...radii) + 4;
    const ns = "http://www.w3.org/2000/svg";

    const schools = document.createElement("div");
    schools.className = "legend-schools";
    for (const school of SCHOOL_ORDER)
    {
        const item = document.createElement("span");
        item.className = "legend-school";
        const swatch = document.createElement("span");
        swatch.className = "swatch";
        swatch.style.background = SCHOOL_COLORS[school];
        item.append(swatch, SCHOOL_LONG_NAMES[school]);
        schools.append(item);
    }

    const sizes = document.createElement("div");
    sizes.className = "legend-sizes";
    const heading = document.createElement("span");
    heading.className = "legend-heading";
    heading.textContent = "Players from a town:";
    sizes.append(heading);
    counts.forEach((count, index) =>
    {
        const r = radii[index] ?? 0;
        const item = document.createElement("span");
        item.className = "legend-size";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("width", String(2 * r + 4));
        svg.setAttribute("height", String(sizeHeight));
        svg.setAttribute("aria-hidden", "true");
        const circle = document.createElementNS(ns, "circle");
        circle.setAttribute("cx", String(r + 2));
        circle.setAttribute("cy", String(sizeHeight - r - 2));
        circle.setAttribute("r", String(r));
        circle.setAttribute("class", "legend-circle");
        svg.append(circle);
        item.append(svg, String(count));
        sizes.append(item);
    });

    container.replaceChildren(schools, sizes);
}
