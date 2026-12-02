# Redactions in these public transcript copies

These are **public-safe copies, not the unedited originals.** The original JSONL files are kept privately, read-only, with SHA-256 checksums: snapshot `research-planning-20261202T233334+0530`, taken when implementation began. They can be shared privately on request.

Changes made, all by `make_public.py` (exact string substitutions; nothing else was touched; every line is still valid JSON):

| Replaced | Replacement | Why |
|---|---|---|
| The hiring access key (the 32-character code; it also appears inside the personal brief-PDF URL) | `[REDACTED_ACCESS_KEY]` | Credential: it authorises calls to the hiring server |
| The applicant's email address (used to start the assignment) | `[REDACTED_EMAIL_1]` | Personal identifier in a public repository |
| A second account email that appeared in session context | `[REDACTED_EMAIL_2]` | Personal identifier |
| Fragments of those addresses typed into search commands | `[REDACTED_EMAIL_FRAGMENT]` | Same |
| Credential patterns (GitHub, Anthropic/OpenAI, Vercel, Bearer tokens) | `…[REDACTED]` | Defensive; **0 matches** in these files |

Per file:

| Public file | Bytes | Redactions | SHA-256 of raw original | SHA-256 of public copy |
|---|---|---|---|---|
| `01-main-session-research-and-planning/session-7f19daab-f215-4451-adb9-7be580647799.jsonl` | 2,248,560 | hiring access key: 6, email [REDACTED_EMAIL_1]: 11, email [REDACTED_EMAIL_2]: 3, email fragment (local part / domain in search commands): 4 | `25b8d91c06329639…` | `2a5fbbf2499c372f…` |
| `02-research-subagents/agent-a0399d79be446d347.jsonl` | 7,881,324 | none | `dfc475a8e3dfc183…` | `dfc475a8e3dfc183…` |
| `02-research-subagents/agent-a32ad320c0b90e28d.jsonl` | 61,821 | none | `5bc90764944ae7b9…` | `5bc90764944ae7b9…` |
| `02-research-subagents/agent-a461880a4de15f557.jsonl` | 2,867,920 | none | `3635efc68cf32cac…` | `3635efc68cf32cac…` |
| `02-research-subagents/agent-af29cb6c52b013692.jsonl` | 4,651,079 | none | `bf42d30bb621bd16…` | `bf42d30bb621bd16…` |

The full hashes are in `manifest.json`.

The `.md` files beside each JSONL are complete renderings of the redacted JSONL for reading in a browser. All messages, tool calls and tool results are included, in order. Only base64 image payloads are replaced by a placeholder; the images are still in the JSONL.
