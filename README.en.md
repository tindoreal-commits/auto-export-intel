# Auto Export Intelligence Workbench

> A daily-driver intelligence workbench for Chinese automotive exports: policy → data → plants → markets → content.
> A single-file offline dashboard plus a method an AI agent can load and follow.

[![CI](https://github.com/tindoreal-commits/auto-export-intel-/actions/workflows/ci.yml/badge.svg)](https://github.com/tindoreal-commits/auto-export-intel-/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

![overview](assets/preview-overview.png)

## Why

The hard part of export intelligence is not finding news. It is deciding, every day: **which changes affect this shipment, by how much, from when, and what to do next.**

This repo ships three things:

1. **An offline workbench** (`assets/workbench.html`) — ten pages, one dataset, double-click to open. No server, no network, no upload.
2. **A method** (`references/`) — source hierarchy, HS classification, tariff structure, market access, logistics, eight market cards, scoring model, report templates.
3. **Runnable scripts** (`scripts/`) — data validation, customs CSV import, market scoring, weekly briefs. Standard library only.

It is also an **Agent Skill**: `SKILL.md` lives at the repo root and works with Claude Code, DeepSeek Harness, Codex and other Agent Skills–compatible runtimes.

## Quick start

```bash
git clone https://github.com/tindoreal-commits/auto-export-intel-.git
open auto-export-intel/assets/workbench.html      # macOS
start auto-export-intel\assets\workbench.html     # Windows
```

Or load it as a skill by copying the folder into `~/.claude/skills/` or `~/.dsh/skills/`.

CLI:

```bash
python scripts/validate_data.py
python scripts/build_workbench.py
python scripts/score_markets.py --explain
python scripts/make_brief.py --days 7 --out reports/brief.md
```

Requirements: Python 3.10+, Node 20+ (tests only). **Zero runtime dependencies.**

## The ten pages

Overview · Global customs & market access · China export policy · Export data (monthly / destinations / powertrain / provinces / used cars) · Overseas plants · Imports & sales with opportunity scoring · News alerts · Launch calendar · Content distribution (X / WeChat / Xiaohongshu) · Social analytics.

## Data honesty

The built-in dataset is a **demo snapshot**, not facts. Every record carries a source and a confidence level; demo months are flagged `estimated`; the UI shows a persistent "demo snapshot" badge. Replace it with your own official data before quoting anything externally.

Three rules are enforced by design:

1. No demo number is presented as an official monthly figure.
2. A failed sync is never rendered as success.
3. Every policy keeps source + confidence + effective date.

## The six-step loop

Scope the decision → collect from tiered sources → store in `data/seed.json` → analyse change / exposure / timing → deliver a brief, playbook or scorecard → review the call.

See [`SKILL.md`](SKILL.md) and [`references/workflow.md`](references/workflow.md).

## Tests

```bash
node --test tests/core.test.mjs
python -m unittest discover -s tests -v
python scripts/validate_data.py --strict
python scripts/build_workbench.py --check
```

## Limits

- No live fetching: the workbench never calls external APIs. An agent fetches, writes JSON, then rebuilds.
- Not legal, tax or customs advice.
- Single-user, local-only storage; no accounts or sync.
- Publishing is manual by design: copy, review, send.

## License

[MIT](LICENSE) © 2026 tindoreal
