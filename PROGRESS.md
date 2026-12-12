# PROGRESS

## Current goal
v4 on `agent/v4-polish`: a small signature evidence replay, current and reproducible results, and walkthrough notes for the project video. Merge once CI passes.

## Done
- Evidence replay on the empty Ask view (`web/src/components/EvidenceReplay.tsx`, `replay.css`): Question, Excerpts and Answer frames for one recorded fixture answer, with Play, Pause, Step and Reset. Source label: recorded fixture result. Choreography in `docs/design/motion.md`.
- Ask starter examples now come from the exported reference answers (one cited, one abstention) instead of re-running retrieval.
- `docs/video-notes.md`: demo command, click path, numbers with labels and sources, and the design idea to highlight.

## Measured locally (2026-12-11, Windows)
- `evaluate-qa` and `export-web` re-run from the fixtures reproduce `docs/results/qa-eval.json` and `web/public/data/*.json` exactly.
- Results unchanged (measured on fixture, tuned on the same questions): recall 0.79, precision 0.65 and 0.66, abstention 1.00, lexical-only ablation 0.29. The Evaluation view and README match the JSON.
- Web: Prettier, ESLint, TypeScript, 35 Vitest tests and the Vite production build pass.
- Production build in headless Chrome (Playwright, channel "chrome"): 92 of 92 checks pass, covering replay exact-line navigation into the inspector, focus restoration on Escape, playback stopping offscreen, on hidden documents and when a citation is focused, reduced motion static frames, forced-colors step marker, no horizontal overflow at 320 px and 720 px at 2x, and zero axe WCAG A/AA violations at 1440 px and 375 px in both themes.

## 2026-12-12 release-readiness
- Upstream audit in `docs/research/upstream-audit.md` (EnvBench, octobox): benchmark later or defer, nothing adopted.
- Extraction ignores symlinks that resolve outside the repository root. New test added; it skips locally because Windows refused symlink creation, so it is verified only where symlinks work (Linux CI).
- Local: ruff, mypy and pytest pass, 75 passed and 1 skipped (`.venv` from requirements-dev.txt).

## Limits / not verified
- Automated axe scans and scripted keyboard checks do not establish full WCAG conformance.
- `verify` does not invoke nested `web/` npm scripts; web checks were run directly in `web/`.
- Not built: public GitHub fetching, held-out eight-repository benchmark, model summaries, desktop or mobile clients.

## Next
1. Merge the v4 PR once CI is green.
2. Run the symlink test in Linux CI.
3. Reject stale commit evidence in `ask`/`brief`, then the desktop shell.
4. Define the next release scope and acceptance criteria before expanding beyond the local-fixture slice.
