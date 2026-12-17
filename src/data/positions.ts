// Position groups for the filter. The raw position code stays on each Player; this file only says
// which group a code belongs to. The table matches PLAN.md ("Position groups").

export type PositionGroup =
    | "QB"
    | "RB"
    | "WR"
    | "TE"
    | "OL"
    | "DL"
    | "LB"
    | "DB"
    | "Specialists"
    | "Athlete";

// Each group and the raw codes in it, in the order the dropdown lists them.
export const POSITION_CODES: Record<PositionGroup, readonly string[]> =
{
    QB: ["QB"],
    RB: ["RB", "FB"],
    WR: ["WR"],
    TE: ["TE", "TE/FB"],
    OL: ["OL", "OT", "OG", "C/OG", "C", "OG/C", "OT/OG"],
    DL: ["DL", "DE", "DT"],
    LB: ["LB"],
    DB: ["DB", "S", "CB", "S/N"],
    Specialists: ["K", "KP", "LS", "P", "K/P", "P/K", "PK", "P/KO"],
    Athlete: ["ATH"],
};

export const POSITION_GROUPS: readonly PositionGroup[] =
    ["QB", "RB", "WR", "TE", "OL", "DL", "LB", "DB", "Specialists", "Athlete"];

const groupByCode: ReadonlyMap<string, PositionGroup> = new Map(
    POSITION_GROUPS.flatMap((group) => POSITION_CODES[group].map((code): [string, PositionGroup] => [code, group]))
);

// The group for a raw position code, or undefined for a code not in the table.
// Codes match exactly ("OL", not "ol"); the data step rejects unknown codes before they get here.
export function positionGroup(code: string): PositionGroup | undefined
{
    return groupByCode.get(code);
}
