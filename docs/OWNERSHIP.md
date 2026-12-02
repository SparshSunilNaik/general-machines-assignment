# File ownership and interfaces (implementation phase)

The coordinator (the lead session) owns the contracts and integration. Each agent edits **only** its own paths. Agents work on their own git worktree and branch; the coordinator merges into `main`.

| Owner | Paths (exclusive write) | Public surface |
|---|---|---|
| Coordinator | `src/contracts/**`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `spec/**`, `docs/**`, `README.md` | `src/contracts/engine.ts`, `src/contracts/map.ts` |
| Agent 1: engine | `src/engine/**` (including `*.test.ts` unit tests beside the code) | `src/engine/index.ts` exports `analyze`, `ENGINE_VERSION`, and `src/engine/worker.ts` (Web Worker: `{type:'context', context}` and `{type:'analyze', id, input}` messages in, `{id, result}` out) |
| Agent 2: map, 3D and data | `src/map/**`, `scripts/bake/**`, `public/data/**` | `src/map/index.ts` default-exports `<SiteMap/>` (`SiteMapProps`); baked files `public/data/{zoning,roads,buildings,platforms}.geojson` and `manifest.json` |
| Agent 3: app | `src/app/**` (React shell, state store, panels, styles, engine client, fixtures) | `src/app/App.tsx` |
| Agent 4: verification | `tests/**`, `playwright.config.ts`, `vercel.json`, `.github/**` | `npm run test`, `npm run test:e2e` |

Rules:
- **Dependencies:** ask the coordinator. Don't edit `package.json`. Versions must be at least 14 days old, pinned exactly.
- **Contracts are frozen.** If one is wrong, report it; don't work around it with casts.
- Keep `npm run typecheck` green on your branch. Commit small, meaningful commits on your branch.
- Never touch `~/.config/general-machines`, transcripts or `.env*`.
