// A multi-choice dropdown built from native checkboxes inside <details>, so touch, keyboard (Tab, Space,
// Enter) and screen readers work without extra code. Nothing checked means "all".
//
// The first row is "All" (chunk 7b): it is ticked whenever nothing else is, ticking it clears this dropdown's
// choices, and picking any choice unticks it. Options with a `group` sit under a heading (the town dropdown's
// states). setOptions swaps the list and keeps only the choices still offered.

import { keepOffered } from "./options";
import type { Option } from "./options";

export type MultiSelect =
{
    element: HTMLElement;
    // Replaces the options. Choices that are no longer offered are dropped; returns the choices that remain.
    // It does not call onChange: the caller puts the result in the filters itself, so the page renders once.
    setOptions: (options: readonly Option[]) => Set<string>;
};

export function createMultiSelect(label: string, allLabel: string, initialOptions: readonly Option[],
    onChange: (choices: Set<string>) => void): MultiSelect
{
    const wrapper = document.createElement("div");
    wrapper.className = "field";

    const details = document.createElement("details");
    details.className = "multi";
    const summary = document.createElement("summary");
    details.append(summary);

    const list = document.createElement("div");
    list.className = "multi-list";
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", label);
    details.append(list);

    let options: readonly Option[] = initialOptions;
    let choices = new Set<string>();

    // The "All" row stays put when the options change.
    const allRow = document.createElement("label");
    allRow.className = "multi-option multi-all";
    const allBox = document.createElement("input");
    allBox.type = "checkbox";
    allRow.append(allBox, document.createTextNode(" All"));
    const optionRows = document.createElement("div");
    list.append(allRow, optionRows);

    function updateSummary(): void
    {
        let text = allLabel;
        if (choices.size === 1)
        {
            text = options.find((option) => choices.has(option.value))?.label ?? allLabel;
        }
        else if (choices.size > 1)
        {
            text = `${choices.size} selected`;
        }
        summary.textContent = `${label}: ${text}`;
        allBox.checked = choices.size === 0;
    }

    function changed(): void
    {
        updateSummary();
        onChange(new Set(choices));
    }

    allBox.addEventListener("change", () =>
    {
        // Unticking "All" with nothing else picked would mean "none", which the filters can't show: keep it ticked.
        if (!allBox.checked)
        {
            allBox.checked = choices.size === 0;
            return;
        }
        choices.clear();
        optionRows.querySelectorAll<HTMLInputElement>("input[type=checkbox]").forEach((box) =>
        {
            box.checked = false;
        });
        changed();
    });

    function buildRows(): void
    {
        optionRows.replaceChildren();
        let groupBox: HTMLElement = optionRows;
        let groupName: string | undefined;
        options.forEach((option, index) =>
        {
            if (option.group !== undefined && option.group !== groupName)
            {
                groupName = option.group;
                groupBox = document.createElement("div");
                groupBox.setAttribute("role", "group");
                const heading = document.createElement("div");
                heading.className = "multi-heading";
                heading.id = `${label.toLowerCase().replaceAll(/[^a-z]+/g, "-")}-group-${index}`;
                heading.textContent = option.group;
                groupBox.setAttribute("aria-labelledby", heading.id);
                groupBox.append(heading);
                optionRows.append(groupBox);
            }

            const row = document.createElement("label");
            row.className = "multi-option";
            const box = document.createElement("input");
            box.type = "checkbox";
            box.value = option.value;
            box.checked = choices.has(option.value);
            box.addEventListener("change", () =>
            {
                if (box.checked)
                {
                    choices.add(option.value);
                }
                else
                {
                    choices.delete(option.value);
                }
                changed();
            });
            row.append(box, document.createTextNode(` ${option.label}`));
            groupBox.append(row);
        });
    }

    function setOptions(next: readonly Option[]): Set<string>
    {
        options = next;
        choices = keepOffered(choices, next);
        buildRows();
        updateSummary();
        return new Set(choices);
    }

    // Close on Escape (focus goes back to the summary) and when focus or a tap lands elsewhere.
    details.addEventListener("keydown", (event) =>
    {
        if (event.key === "Escape" && details.open)
        {
            details.open = false;
            summary.focus();
        }
    });
    document.addEventListener("pointerdown", (event) =>
    {
        if (details.open && event.target instanceof Node && !details.contains(event.target))
        {
            details.open = false;
        }
    });
    // Opening one dropdown closes the others.
    details.addEventListener("toggle", () =>
    {
        if (details.open)
        {
            document.querySelectorAll<HTMLDetailsElement>("details.multi[open]").forEach((other) =>
            {
                if (other !== details)
                {
                    other.open = false;
                }
            });
        }
    });

    buildRows();
    updateSummary();
    wrapper.append(details);
    return { element: wrapper, setOptions };
}
