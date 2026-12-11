# Onboard v0.1 base: architecture

Python package `onboard` under `src/`. Dependencies point one way: `cli` -> `export`, `evaluation`, `qa`, `brief`, `store`, `extract` -> `domain`. The web app in `web/` only reads JSON files produced by `export`.

| Module | Responsibility |
|---|---|
| `domain` | Frozen value objects: Evidence, Statement, Brief, Section kinds, evidence id derivation. No I/O. |
| `markdown` | Pure parsing of headings, fenced blocks and list items with line numbers. |
| `extract` | Builds the ordered evidence list from a folder and a commit id. |
| `store` | SQLite evidence store keyed by repository and commit. |
| `brief` | Builds the brief from evidence and rejects statements without existing evidence ids. |
| `qa` | Deterministic question answering: token overlap plus intent weights over evidence; every answer line cites an evidence id; abstains below a minimum score. |
| `evaluation` | Precision and recall of brief statements and of cited locations for questions, against hand-written gold. |
| `export` | Writes the JSON the web app reads (briefs, excerpts, retrieval settings, Python reference answers, evaluation). |
| `cli` | `onboard brief`, `ask`, `evaluate`, `evaluate-qa`, `export-web`; resolves the commit through an injected resolver backed by `git`. |

Decisions: standard library only; SQLite through `sqlite3`; the commit id is injected so extraction stays deterministic; no network access anywhere in the package.

The web app (`web/`, React, Vite, TypeScript) is client-only. Its `retrieval.ts` is a port of `qa`; a Vitest test replays the Python reference answers exported with the data and requires identical output, and a Python test requires the committed data to equal a fresh export.
