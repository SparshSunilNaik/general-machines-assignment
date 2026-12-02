# General Machines — Founding Team Engineer Assignment

Public repository for the General Machines generalist engineering assessment.

## Status

**Live:** https://general-machines-assignment-tau.vercel.app/ (auto-deploys from `main`)

**Research and planning complete (2 Dec 2026). Implementation next.**

The task: a browser tool that, given a plot drawn on a map in Bangkok, its road and a building type, shows the rules that apply, the space the building may fill (in 3D, on the real site), and at least two concept designs, each with a pass/fail checklist. Scope: one zone, **ย.10** (high-density residential) of the Bangkok Comprehensive Plan B.E. 2556.

- [Research](docs/RESEARCH.md): legal status, rules with Thai sources, data sources, demo plot
- [Decisions](docs/DECISIONS.md) · [Risks](docs/RISKS.md) · [Plan](docs/PLAN.md)
- [Typed rules spec](spec/rules-spec.ts)
- [Raw research notes and verification scripts](docs/research-notes/)

## Workflow

1. Start the official assignment in a transcript-preserving Claude Code session.
2. Store the brief and seven required submission parts in private/local notes first. Do **not** publish an access key, email, phone number, or private MCP responses.
3. Implement and test the browser-based deliverable against the actual brief.
4. Deploy the live tool (Vercel or GitHub Pages depending on requirements).
5. Complete an original write-up with all seven parts, and verify public access to the live tool, repository, document, and résumé.
6. Submit before the server deadline and verify the receipt.

## Security

Never commit `.env*`, MCP access keys, credentials, raw unredacted transcripts containing secrets, or personal contact information. Review required transcript exports for sensitive information and follow the hiring instructions.

## Scope

See [docs/PLAN.md](docs/PLAN.md).
