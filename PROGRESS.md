# PROGRESS

## Release readiness (2026-12-12)
Local work on work/release-readiness. No hosted run or publication.
- Keyboard pass on Windows reproduced lost focus after clearing empty evidence results and after desktop folder selection. Both now focus the relevant input. Electron also returns focus from Ask on error or abstention, clears results on folder changes and ignores superseded replies.
- Production web build and Edge scripts/import-ui.cjs passed invalid and stale imports, retry, citation focus, Escape return and empty filter recovery. Electron scripts/desktop-ui.cjs passed selection, stale rejection, keyboard retry, citations and folder reset with a real clone and Python CLI. Only the native picker was stubbed. Run from the root with NODE_PATH pointing at artifacts/ui-tools/node_modules and Python in .venv/Scripts.
- Five desktop tests passed. Rebuilt the unsigned Windows ZIP and checksum and verified extracted clean, dirty and restored runs. Manual screen-reader and native picker checks remain open.
- Windows ran the external junction fallback because file symlink creation required privilege. Ubuntu 24.04 under WSL passed the same test with real external file symlinks.
- Edge passed scripts/import-ui.cjs against the production build. Keyboard focus survives import, invalid and stale folders report errors, retry succeeds, and an imported Ask starter opens a cited README excerpt.
- The Windows x64 ZIP and SHA-256 file are under artifacts/release. The extracted package passed desktop/scripts/verify-zip.cjs with only System32 and Git on PATH, including dirty rejection, recovery, sandbox and folder access checks.
- Protected workflow .github/workflows/apps.yml now also runs Chrome import and extracted ZIP checks. Hosted execution and the protected-change label are outstanding.

## Earlier v4 work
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
- Extraction ignores symlinks that resolve outside the repository root. See the platform checks above.
- Local: ruff, mypy and pytest pass, 75 passed and 1 skipped (`.venv` from requirements-dev.txt).

## 2026-12-12 round 2 (measured locally, Windows)
- Stale evidence: `ask` and `brief` return exit 3 with a JSON error for a dirty tree (modified or untracked files), a folder that is not a git root, or `--commit` other than HEAD. Cached evidence for an older commit is not reused. 7 new tests in `tests/test_stale.py` use real temporary git repositories. `verify --fast` passes, 84 passed.
- Desktop: `desktop/` Electron shell (see `docs/desktop.md`). 5 `node --test` unit tests pass.
- Clean install, end to end: the repository was cloned to a temp folder, installed with `pip install` into a fresh venv, and the Electron smoke run loaded the sandboxed renderer and asked through IPC. "Where is the source code?" returned cited evidence at the clone's HEAD commit. A folder that was not chosen was rejected. `require` and `process` were undefined in the renderer. After an untracked file was added, the same run returned `stale_evidence`. "How do I install?" abstained on this repository (expected FAIL in the smoke, which requires citations).

## 2026-12-12 round 3 (measured locally, Windows)
- Web local import (`docs/web-import.md`): 9 new Vitest tests with real temporary git repositories cover clean import at HEAD, modified and deleted files, untracked files left out, a CRLF checkout, packed refs, index v4 and missing `.git`. Exact parity with the Python export for both fixtures. Web: Prettier, ESLint, tsc and 44 tests pass, and the Vite build succeeds.
- CLI: a missing git binary returns `git_unavailable` (exit 3). The test failed before the fix and passes after it. `verify --fast` passes.
- Desktop package (`docs/desktop.md`): Windows x64 folder with bundled CPython 3.11.9 (pinned SHA-256), Apache LICENSE and NOTICE, and third-party licenses. Ran the packaged exe with PATH reduced to System32 plus Git, so there was no system Python, against a fresh clone. It returned a cited answer at the HEAD commit, rejected an untracked file as `stale_evidence`, and recovered after the file was removed. With PATH reduced to System32 only it reported `git_unavailable`.
- CI: new `.github/workflows/apps.yml` (web checks on Ubuntu; desktop format, tests, package and packaged smoke on Windows). The smoke step was run locally and passed. It has not run on GitHub. `.github/**` is protected, so the PR needs the `protected-change` label.

## Limits / not verified
- Automated axe scans and scripted keyboard checks do not establish full WCAG conformance.
- `verify` does not invoke nested `web/` npm scripts; web checks were run directly in `web/`.
- Not built: public GitHub fetching, held-out eight-repository benchmark, model summaries, mobile clients.

## Next
Run hosted CI with the protected-change label when authorized. Manual screen-reader testing, signed distribution, remote setup verification and a held-out public benchmark remain open.


## 2026-12-12: targeted design fixes

- Switched body prose, labels, and answers from monospace to proportional sans-serif (`IBM Plex Sans`), keeping monospace for code, file paths, and commands.
- Moved to the `onboard` dark moss-slate palette (`#141715` background, `#1E231E` surface, `#E6E9E2` text, `#A4AFA4` secondary, `#A3D98C` accent, `#354038` divider) in `web/src/styles.css` and `web/index.html`.
- Replaced uppercase letter-spaced micro-labels (`.eyebrow`, `.example-label`) with sentence-case body labels.
- Regenerated `docs/images/` screenshots at 1440x900 and 390x844.
- Verified with `npm test` (44 passed, 0 failed), `npm run build` (`tsc --noEmit && vite build`), and `GUARD_BASE=origin/main python scripts/guard.py`.
