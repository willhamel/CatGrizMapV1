// The US map (decision 1): state shapes from us-atlas in D3's geoAlbersUsa, in a plain news-graphic style.
// It fits the whole country, or the picked states (decision 7), and tells its owner when the width changes.
// The dots are drawn by dots.ts into `dotLayer`, on top of the states.

import { geoAlbersUsa, geoPath, select } from "d3";
import type { GeoProjection } from "d3";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import statesFile from "us-atlas/states-10m.json";
import { isUsState, US_STATE_NAMES } from "../data/states";
import type { Project } from "./place";

type StateProperties = { name: string };
type StateFeature = Feature<Polygon | MultiPolygon, StateProperties>;
type StatesTopology = Topology<{ states: GeometryCollection<StateProperties> }>;

export type Basemap =
{
    // The layer the dots are drawn into.
    readonly dotLayer: SVGGElement;
    // The current width in pixels (one SVG unit is one pixel).
    width(): number;
    // Longitude, latitude to x, y with the current view; null off the map.
    project: Project;
    // Zooms to the picked states, or to the whole US if none of them is a US state. Cheap if nothing changed.
    showStates(states: ReadonlySet<string | null>): void;
    destroy(): void;
};

// A tiny runtime check instead of a cast: the file is JSON, so TypeScript only knows it as "some object".
function isStatesTopology(value: unknown): value is StatesTopology
{
    if (typeof value !== "object" || value === null || !("type" in value) || value.type !== "Topology")
    {
        return false;
    }
    return "objects" in value && typeof value.objects === "object" && value.objects !== null && "states" in value.objects;
}

// The 50 states and DC; us-atlas also holds the territories, which the map leaves out.
function loadStates(): StateFeature[]
{
    const file: unknown = statesFile;
    if (!isStatesTopology(file))
    {
        throw new Error("us-atlas/states-10m.json is not the expected TopoJSON.");
    }
    const names = new Set(Object.values(US_STATE_NAMES));
    return feature(file, file.objects.states).features
        .filter((state): state is StateFeature => state.geometry.type === "Polygon" || state.geometry.type === "MultiPolygon")
        .filter((state) => names.has(state.properties.name));
}

const PADDING = 12;
const PHONE_MAX_WIDTH = 640;

export function createBasemap(container: HTMLElement, onResize: () => void): Basemap
{
    const states = loadStates();
    const codeByName = new Map(Object.entries(US_STATE_NAMES).map(([code, name]) => [name, code]));

    const svg = select(container).append("svg").attr("class", "map").attr("aria-label", "Map of players' hometowns");
    const stateLayer = svg.append("g").attr("class", "states");
    const dotLayer = svg.append("g").attr("class", "dots");

    let projection: GeoProjection = geoAlbersUsa();
    let width = 0;
    let height = 0;
    let picked: ReadonlySet<string | null> = new Set();
    let drawnKey = "";

    // The whole country is wider than tall; on a phone it gets a little more height.
    function measure(): void
    {
        width = Math.floor(container.clientWidth);
        height = Math.round(width * (width <= PHONE_MAX_WIDTH ? 0.72 : 0.62));
        svg.attr("viewBox", `0 0 ${width} ${height}`);
    }

    function pickedFeatures(): StateFeature[]
    {
        const chosen = states.filter((state) =>
        {
            const code = codeByName.get(state.properties.name);
            return code !== undefined && picked.has(code);
        });
        return chosen.length > 0 ? chosen : states;
    }

    // Refits the projection and redraws the state shapes, but only when the view really changed.
    function draw(): void
    {
        const key = `${width}x${height}|${[...picked].filter(isUsState).sort().join(",")}`;
        if (width === 0 || key === drawnKey)
        {
            return;
        }
        drawnKey = key;

        const shown = pickedFeatures();
        const collection: FeatureCollection<Polygon | MultiPolygon, StateProperties> = { type: "FeatureCollection", features: shown };
        projection = geoAlbersUsa().fitExtent([[PADDING, PADDING], [width - PADDING, height - PADDING]], collection);

        const path = geoPath(projection);
        const highlighted = new Set(shown.map((state) => state.properties.name));
        const zoomed = shown.length < states.length;
        stateLayer
            .selectAll<SVGPathElement, StateFeature>("path")
            .data(states, (state) => state.properties.name)
            .join("path")
            .attr("d", (state) => path(state) ?? "")
            .attr("class", (state) => (zoomed && highlighted.has(state.properties.name) ? "state picked" : "state"));
    }

    measure();
    draw();

    // Phone rotation or window resize: the map and the dots are redrawn at the new width.
    let lastWidth = width;
    const observer = new ResizeObserver(() =>
    {
        const next = Math.floor(container.clientWidth);
        if (next === 0 || next === lastWidth)
        {
            return;
        }
        lastWidth = next;
        measure();
        draw();
        onResize();
    });
    observer.observe(container);

    return {
        dotLayer: dotLayer.node() ?? document.createElementNS("http://www.w3.org/2000/svg", "g"),
        width: () => width,
        project: (lon, lat) => projection([lon, lat]),
        showStates(next)
        {
            picked = next;
            draw();
        },
        destroy()
        {
            observer.disconnect();
        },
    };
}
