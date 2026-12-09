# Onboard v0.1 base: architecture

Python package `onboard` under `src/`. Dependencies point one way: `cli` -> `brief`, `evaluation`, `store`, `extract` -> `domain`.

| Module | Responsibility |
|---|---|
| `domain` | Frozen value objects: Evidence, Statement, Brief, Section kinds, evidence id derivation. No I/O. |
| `markdown` | Pure parsing of headings, fenced blocks and list items with line numbers. |
| `extract` | Builds the ordered evidence list from a folder and a commit id. |
| `store` | SQLite evidence store keyed by repository and commit. |
| `brief` | Builds the brief from evidence and rejects statements without existing evidence ids. |
| `evaluation` | Precision and recall of brief statements against gold lists. |
| `cli` | `onboard brief <folder>`; resolves the commit through an injected resolver backed by `git`. |

Decisions: standard library only; SQLite through `sqlite3`; the commit id is injected so extraction stays deterministic; no network access anywhere in the package.
