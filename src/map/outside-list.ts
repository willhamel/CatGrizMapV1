// The list below the map (decision 9): players whose hometown has no dot, because it is outside the US map
// (North Vancouver, Montreal) or has no coordinates (Dakar, Melbourne). It follows the filters like the dots do.

import type { OutsideTown } from "./place";
import { SCHOOL_NAMES } from "./dots";

export function renderOutsideList(container: HTMLElement, towns: readonly OutsideTown[]): void
{
    if (towns.length === 0)
    {
        container.hidden = true;
        container.replaceChildren();
        return;
    }
    container.hidden = false;

    const heading = document.createElement("h2");
    heading.textContent = "Not on the map";
    const note = document.createElement("p");
    note.textContent = "These players come from outside the US map or from a town with no map location.";

    const list = document.createElement("ul");
    for (const town of towns)
    {
        const item = document.createElement("li");
        const place = document.createElement("strong");
        place.textContent = town.state === null ? town.hometown : `${town.hometown}, ${town.state}`;
        const players = town.players.map((player) => `${player.name} (${SCHOOL_NAMES[player.school]})`).join(", ");
        item.append(place, `: ${players}`);
        list.append(item);
    }

    container.replaceChildren(heading, note, list);
}
