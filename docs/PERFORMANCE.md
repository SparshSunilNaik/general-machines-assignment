# Performance measurements

Measured on 3 Dec 2026 against the production build (`vite preview`), with the Soi 22 demo plot at a 1440×900 viewport.

| Metric | Hardware GPU (Apple M4, ANGLE/Metal, headless Chromium) | Software WebGL (SwiftShader, CI) |
|---|---|---|
| Frame rate while dragging a plot vertex for 3 s | **60 fps median**, p95 frame 21.6 ms | 6 fps median |
| Engine recompute in the worker (`window.__perf.computeMs`) | about 31 ms | about 37 ms |
| Recompute round trip over 20 vertex edits (perf suite) | — | p95 77.7 ms (median 73.5) |
| Mouse-up to DOM updated (perf suite) | — | median 19 ms, p95 27 ms |
| `analyze()` alone (vitest, Node) | about 18–24 ms median | — |

How it stays smooth:
- The engine runs in a Web Worker, with only one request in flight; stale inputs are dropped, so the newest input always wins.
- Map edits are throttled to one per animation frame.
- three.js meshes are rebuilt only for the layers that changed, and old ones are disposed.
- Context buildings are a single MapLibre fill-extrusion layer of 8,667 features. No runtime API calls are needed for any rule.

The frame-rate assertion runs only on hardware GPUs. CI uses SwiftShader, where it records the number and checks only that animation continues.
