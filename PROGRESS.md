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

## 2026-12-12 round 2 (measured locally, Windows)
- Stale evidence: `ask` and `brief` return exit 3 with a JSON error for a dirty tree (modified or untracked files), a folder that is not a git root, or `--commit` other than HEAD. Cached evidence for an older commit is not reused. 7 new tests in `tests/test_stale.py` use real temporary git repositories. `verify --fast` passes, 82 passed and 1 skipped.
- Desktop: `desktop/` Electron shell (see `docs/desktop.md`). 5 `node --test` unit tests pass.
- Clean install, end to end: the repository was cloned to a temp folder, installed with `pip install` into a fresh venv, and the Electron smoke run loaded the sandboxed renderer and asked through IPC. "Where is the source code?" returned cited evidence at the clone's HEAD commit. A folder that was not chosen was rejected. `require` and `process` were undefined in the renderer. After an untracked file was added, the same run returned `stale_evidence`. "How do I install?" abstained on this repository (expected FAIL in the smoke, which requires citations).

## 2026-12-12 round 3 (measured locally, Windows)
- Web local import (`docs/web-import.md`): 9 new Vitest tests with real temporary git repositories cover clean import at HEAD, modified and deleted files, untracked files left out, a CRLF checkout, packed refs, index v4 and missing `.git`. Exact parity with the Python export for both fixtures. Web: Prettier, ESLint, tsc and 44 tests pass, and the Vite build succeeds. The import UI was type-checked but not driven in a browser.
- CLI: a missing git binary returns `git_unavailable` (exit 3). The test failed before the fix and passes after it. `verify --fast` passes.
- Desktop package (`docs/desktop.md`): Windows x64 folder with bundled CPython 3.11.9 (pinned SHA-256), Apache LICENSE and NOTICE, and third-party licenses. Ran the packaged exe with PATH reduced to System32 plus Git, so there was no system Python, against a fresh clone. It returned a cited answer at the HEAD commit, rejected an untracked file as `stale_evidence`, and recovered after the file was removed. With PATH reduced to System32 only it reported `git_unavailable`.
- CI: new `.github/workflows/apps.yml` (web checks on Ubuntu; desktop format, tests, package and packaged smoke on Windows). The smoke step was run locally and passed. It has not run on GitHub. `.github/**` is protected, so the PR needs the `protected-change` label.

## Limits / not verified
- Automated axe scans and scripted keyboard checks do not establish full WCAG conformance.
- `verify` does not invoke nested `web/` npm scripts; web checks were run directly in `web/`.
- Not built: public GitHub fetching, held-out eight-repository benchmark, model summaries, desktop or mobile clients.

## Next
1. Merge the v4 PR once CI is green.
2. Run the symlink test in Linux CI.
3. Run `apps.yml` on GitHub (needs push approval and the `protected-change` label).
4. Drive web import in a real browser (keyboard and screen reader), add Ask reference answers for imported repositories, and add a signed installer.
5. Define the next release scope and acceptance criteria before expanding beyond the local-fixture slice.
