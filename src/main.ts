import "./style.css";
import { loadPlayers } from "./data/load";
import { startApp } from "./ui/controls";
import { createSources } from "./ui/sources";

const app = document.querySelector<HTMLDivElement>("#app");

if (app)
{
    // TODO(Will): write the page title and intro.
    app.innerHTML = `
        <h1>Cat-Griz Hometown Map</h1>
        <p>TODO(Will): intro.</p>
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
