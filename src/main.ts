import "./style.css";
import { loadPlayers } from "./data/load";
import { startApp } from "./ui/controls";
import { createSources } from "./ui/sources";

const app = document.querySelector<HTMLDivElement>("#app");

if (app)
{
    app.innerHTML = `
        <h1>Cat-Griz Hometown Map</h1>
        <p>Welcome to the Cat-Griz Hometown Map!</p>
        <p>This map plots the hometown of each player for the Montana and Montana State football teams.</p>
        <p>The goal is to have this data go back to 1963, the founding year of the Big Sky Conference.</p>
        <p>You can filter by school, state, hometown, position, year, and all-conference honors.</p>
        <div id="main"><p>Loading players…</p></div>
    `;
    const main = app.querySelector<HTMLDivElement>("#main");
    if (main)
    {
        showPlayers(main);
        app.append(createSources());
    }
}

async function showPlayers(main: HTMLElement): Promise<void>
{
    const result = await loadPlayers(`${import.meta.env.BASE_URL}players.json`);
    main.replaceChildren();
    if (!result.ok)
    {
        const error = document.createElement("p");
        error.className = "error";
        error.setAttribute("role", "alert");
        error.textContent = result.message;
        main.append(error);
        return;
    }
    startApp(main, result.players);
}
