# CatGrizMapV1

An AI-built version of the Cat-Griz hometown map: a static page with a D3 map of where University of Montana (UM)
and Montana State (MSU) football players come from. Built so Will has a working link for a job application that
asks applicants to disclose AI use. Will learns TypeScript by hand in a separate lessons repo,
`C:\Users\willh\repos\CatGrizFootballPlayersMap`; this repo says plainly which parts AI wrote and which Will wrote.
`PLAN.md` is the plan: read it and its Progress section at the start of every session. Will uses he/him.

This is **not** a tutoring repo: Claude writes the code here. Never edit the lessons repo's `src/` or `learn/`
files except as `PLAN.md` chunk 9 says.

## Commands

- `npm run dev`: Vite dev server (no type-check). `npm run check`: `tsc`. `npm test`: Vitest (watch);
  `npx vitest run` for one pass. `npm run build`: check, then build into `dist/`.
- Data step: `.venv/Scripts/python.exe scripts/build_players.py` (rewrites `public/players.json` and
  `data/reports/`). Plain `python` on this machine is the Microsoft Store stub, so use the venv's Python; to
  rebuild the venv: `py -3.13 -m venv .venv`, then `.venv/Scripts/python.exe -m pip install -r requirements.txt`.

## Conventions

- TypeScript strict, no framework, D3, Vite, Vitest; Python (pandas) for the data step.
- `verbatimModuleSyntax` is on: type-only imports use `import type`.
- **Allman braces** in all code: the opening `{` goes on its own line. (Will's lesson code in the first commit is
  left as he wrote it.)
- Tests sit next to the code they test as `*.test.ts`.
- Data accuracy comes before features. Every player keeps a `sourceUrl`.
- Phone-friendly from the start. Check every UI chunk at 375 px wide and at desktop width.
- Will writes the words on the page (title, intro, notes) and the README's AI-use note. Leave clearly marked
  placeholders (`TODO(Will): ...`); Claude only checks their facts.
- `parse.ts` must never use `any` or `as`.
- Never push, make a repo public, enable Pages or download a file without Will's OK in chat.
- Save usage: no subagents; read pages as text; screenshots only for phone-layout checks.
