# Implementation kick-off brief (for a fresh Claude Code session)

You are implementing a browser tool for a Bangkok plot-feasibility assignment. **Deadline: Fri 4 Dec 2026, 22:48 IST.**

## Read first, in this order

1. `docs/PLAN.md`: architecture, algorithms, milestones, acceptance checklist.
2. `spec/rules-spec.ts`: the typed contract. Treat it as binding. If you need to change it, say why in `docs/DECISIONS.md`.
3. `docs/DECISIONS.md` and `docs/RISKS.md`.
4. `docs/RESEARCH.md` §2–7 for rule values and citations. Do not invent rules or values. Every rule in code must reference a citation from the research.

## Non-negotiables

- Geometric envelope ≠ capacity checks ≠ design. FAR and OSR are checks on designs, computed from each design's GFA.
- MultiPolygon everywhere: setback bands can split a plot or punch holes in it.
- No unconditional PASS from an estimate, a secondary-only rule or an interpretation. Use `checkStatus()` / `overallVerdict()`.
- Road width is the legal ROW interval, with its source. Each rule is evaluated at its own worst case.
- Zoning comes from intersecting the plot polygon with the baked BMA layer. A plot in more than one zone is flagged for manual review.
- FAR bonuses are never part of a compliant result.
- Rule-critical data is baked at build time. Never call Overpass at runtime.
- Pin every dependency to a version released at least 14 days ago (no `^` ranges).
- Never commit secrets, `.env*` or transcripts. Never print or read `~/.config/general-machines/*`.

## Working method

- Run three independent tracks as parallel subagents in separate git worktrees: (a) engine + tests, (b) bake scripts + data, (c) UI / map / three.js. Merge to `main` at each milestone in PLAN §3 and push.
- Test first for the engine: property tests (fast-check) on random concave polygons, plus a golden test on the demo plot (Soi 22, ROW 11.0 m, ย.10-7).
- Verify in a real browser (Playwright screenshots, plus manual checks) before calling a milestone done.
- Deploy to Vercel at P0 and redeploy at every milestone.
