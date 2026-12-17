// A multi-choice dropdown built from native checkboxes inside <details>, so touch, keyboard (Tab, Space,
// Enter) and screen readers work without extra code. Nothing checked means "all".

import type { Option } from "./options";

export type MultiSelect =
{
    element: HTMLElement;
};

export function createMultiSelect(label: string, allLabel: string, options: readonly Option[],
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

    const choices = new Set<string>();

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
    }

    for (const option of options)
    {
        const row = document.createElement("label");
        row.className = "multi-option";
        const box = document.createElement("input");
        box.type = "checkbox";
        box.value = option.value;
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
            updateSummary();
            onChange(new Set(choices));
        });
        row.append(box, document.createTextNode(` ${option.label}`));
        list.append(row);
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

    updateSummary();
    wrapper.append(details);
    return { element: wrapper };
}
