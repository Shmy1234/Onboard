# PROGRESS

## Current goal
Finish the local-fixture v0.1 polish on `agent/v2-polish` for review and CI.

## Done
- Deterministic local extraction, SQLite evidence store, citation-checked briefs, ranked QA with abstention, evaluation and export CLI remain operational.
- React workspace includes Ask, Checklist, Brief, Evidence and Evaluation, with keyboard navigation, citation panel focus restoration, resettable per-commit progress and light/dark themes.
- Added extraction, markdown, store, brief, QA, evaluation, export and CLI edge-case coverage, plus web state and component tests.
- Captured real desktop dark/light and 375 px mobile citation screenshots in `docs/images/` and embedded them in README.
- Regenerated fixture exports and evaluation; committed outputs remain unchanged.

## Measured locally (2026-12-11, Windows)
- `GUARD_BASE=origin/main ./verify --full`: pass (format, lint, types, docs, hygiene, Python tests and diff/commit guards).
- Python: 75 tests pass; one existing Hypothesis collection warning for `.hypothesis`.
- Web: prettier, ESLint, TypeScript, 33 Vitest tests and production build pass.
- Headless installed Chrome through Playwright: all five views at 1280 px and 375 px in both themes; 20 axe WCAG A/AA scans with zero violations, zero document overflow and zero browser errors.
- Browser workflow: question submission, citation opening, Escape closing and abstention checked. Screenshots visually inspected.
- QA on the same two tuning fixtures: recall 0.79, precision 0.65/0.66, abstention accuracy 1.00. These are fixture results, not a benchmark.

## Limits / not verified
- CI status for this branch is pending PR creation; `verify` does not include nested `web/` commands, which were run separately.
- Browser audit tooling was local-only (`artifacts/tools/browser-check.cjs`, ignored); automated scans do not establish full accessibility conformance.
- Clean-clone execution was not repeated; existing demo scripts regenerated data successfully in the working environment.
- No acceptance directory yet; the spec still labels its broader first-release scope as draft.
- Not built: public GitHub fetching, held-out eight-repository benchmark, model summaries, Electron or Expo. No live model or external service is used.

## Next
1. Check newest PR CI and merge after review.
2. Define and approve the next release scope and acceptance criteria before expanding beyond the local-fixture slice.
