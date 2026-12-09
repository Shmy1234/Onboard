# PROGRESS (rewrite each session; newest state only; under 60 lines)

## Current goal
Base version v0.1 slice on branch `agent/v01-base`: evidence-first onboarding brief from a local folder. Spec and architecture are drafts pending owner approval.

## Done
- `docs/spec.md` (Status: draft) and `docs/architecture.md` scoped to this base.
- Python package `onboard` (standard library only): evidence model, markdown parsing, deterministic extraction, SQLite evidence store keyed by repository and commit, brief builder that rejects uncited statements, gold evaluation, CLI.
- Fixture repository `tests/fixtures/sample_repo` with hand-written gold answers `tests/fixtures/gold.json`.
- 31 tests pass (measured locally), covering the three backend invariants: cited statements, same commit gives same evidence, no network imports.
- Fixture gold result: setup precision 1.0 / recall 1.0, rules precision 1.0 / recall 1.0 (measured on one hand-written fixture; not a benchmark claim).

## How to run
```
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements-dev.txt
.venv/Scripts/python.exe -m pip install -e .
onboard brief tests/fixtures/sample_repo --repository sample --commit abc123 --out brief.json --db evidence.db
onboard evaluate tests/fixtures/sample_repo --gold tests/fixtures/gold.json --commit abc123
```

## Not verified / known problems
- `./verify --fast` fails only at `py-lint`: ruff, run over the whole repo, flags the protected `scripts/guard.py` (S603, S607, PLR2004, ARG005). Format, types and tests pass. The owner must decide: allow those rules for `scripts/guard.py` in pyproject.toml or fix guard.py. Not changed here because both are protected or weaken checks.
- `pyproject.toml` and `requirements-dev.txt` are new protected paths; review them as a protected change.
- Not built: TypeScript service, web app, CLI in TypeScript, Electron, Expo, GitHub fetching, 8-repository benchmark, model summaries (replay or live).
- Acceptance tests under `acceptance/` do not exist; the spec names four to add.

## Next (max 5, ordered)
1. Owner resolves the guard.py lint question and approves or edits the spec; add acceptance tests.
2. Pick the 8 benchmark repositories and commits; add gold answers.
3. Add public GitHub repository fetch (no writes) behind a port.
4. Add replay summarizer restricted to given evidence ids.
5. TypeScript HTTP API and web brief view.

## Open questions for human
- Benchmark repositories and pinned commits; model access route; CLI or web first.
