# PROGRESS (rewrite each session; newest state only; under 60 lines)

## Current goal
v1 finish on branch `agent/v01-base` (PR #4): cited question answering, measured eval, polished web app. Spec is still a draft pending owner approval.

## Done
- Python package `onboard` (standard library only): evidence extraction, SQLite store, citation-checked brief, `qa` (ranked, cited answers; abstains below a minimum score), gold evaluation, CLI (`brief`, `ask`, `evaluate`, `evaluate-qa`, `export-web`).
- Fixtures: `sample_repo` (Python) and `notes_repo` (Node) with hand-written gold in `tests/fixtures`.
- Web app `web/` (React, Vite, TypeScript): repository picker, Ask with cited answers and excerpt panel, onboarding checklist (saved per commit), brief, evidence browser, evaluation view, dark and light themes, loading, empty and error states, hash routes.
- `demo.ps1` / `demo.sh`: regenerate data and evaluation, start the web app.
- README rewritten with results table; `docs/results/qa-eval.json` is the script output behind it.

## Measured (fixtures only, tuned on the same questions; not a benchmark)
- QA, 14 answerable and 4 unanswerable questions over 2 repos: recall 0.79, precision 0.65 / 0.66, abstention 1.00. Lexical-only ablation: recall 0.29, precision 0.29.
- Brief gold on sample_repo: setup and rules precision 1.0, recall 1.0.
- Tests: 46 Python tests and 4 Vitest tests pass locally. Web typecheck, lint (eslint, original size limits), prettier and build pass.

## Not verified / known problems
- `./verify --fast` fails only at `py-lint` on protected `scripts/guard.py` (owner chose not to change it). Format, types, tests, docs and hygiene pass. `./verify --full` not run.
- `./verify` does not run the `web/` checks (its package.json is not at the repo root); run them from `web/`.
- Dark theme checked in the browser pane at about 800 px width; light theme, mobile width and axe accessibility not checked.
- `pyproject.toml` and `requirements-dev.txt` are protected paths added in the base commit; they need protected-change review.
- Acceptance tests under `acceptance/` still do not exist. AGENTS.md layout section not updated (protected).
- Not built: GitHub fetch, 8-repository benchmark, model summaries, Electron, Expo.

## Next (max 5, ordered)
1. Owner decision on guard.py lint, spec approval, acceptance tests.
2. Add real benchmark repositories with gold answers and a held-out question set.
3. Run axe through Playwright in the web app.
4. Public GitHub fetch behind a port.
5. Replay summarizer restricted to given evidence ids.
