# PROGRESS

## Current goal
Complete the v3 evidence-desk web UI redesign on `agent/v3-design`, verify across desktop and mobile themes, refresh README screenshots, and merge once CI passes.

## Done
- Evaluated three layout directions (`desk`, `journal`, `console`) against the baseline in Chrome and adopted the evidence-desk workspace layout (224 px navigation sidebar on wide screens, flexible answer canvas, 340 px sticky source inspector, and full-height modal dialog on compact viewports).
- Replaced raw theme variables with semantic `light-dark()` and OKLCH tokens across `styles.css`, `workspace.css`, `evidence.css`, and `views.css`, honoring system color scheme until explicitly toggled and supporting `forced-colors` and `prefers-reduced-motion`.
- Redesigned Ask with an evidence-trail answer spine, side-by-side cited vs abstention starter examples, collapsible suggested questions, and commit-annotated citation chips.
- Upgraded the source inspector with automatic scroll to the highlighted hit lines, an accessible `CopyButton` for source excerpts and checklist setup commands, full commit metadata, and focus restoration on Escape/close.
- Extracted `WorkspaceChrome` (`Header`, `Tabs` with icon landmarks, local-index status, and ArrowUp/ArrowDown/ArrowLeft/ArrowRight/Home/End keyboard navigation).
- Refreshed `docs/images/ask-dark.png`, `docs/images/ask-light.png`, and `docs/images/ask-mobile.png` from the redesigned production build.

## Measured locally (2026-12-11, Windows)
- `GUARD_BASE=origin/main ./verify --full`: pass (format, lint, types, docs, hygiene, Python tests, and diff/commit guards).
- Python: 75 tests pass.
- Web: Prettier (`format:check`), ESLint, TypeScript (`tsc --noEmit`), 34 Vitest tests, and Vite production build pass.
- Headless installed Chrome via Playwright (`channel: "chrome"`): all five views plus Ask cited-panel and abstention states tested at 1440 px and 375 px in both dark and light themes; 28 axe WCAG 2.0/2.1/2.2 A/AA scans with zero violations, zero horizontal overflow, and zero console or page errors.
- Keyboard and reduced-motion checks verified: skip link, ArrowDown/Home/End sidebar navigation, Escape closing and focus restoration to the triggering citation button across desktop and mobile, and `transition-duration: 0s` under `prefers-reduced-motion: reduce`.
- QA on the two tuning fixtures remains unchanged: recall 0.79, precision 0.65/0.66, abstention accuracy 1.00 (measured on fixture, not a benchmark).

## Limits / not verified
- Automated axe scans and scripted keyboard checks do not establish full WCAG accessibility conformance.
- `verify` does not invoke nested `web/` npm scripts; web checks were run directly in `web/`.
- Not built: public GitHub fetching, held-out eight-repository benchmark, model summaries, Electron or Expo clients. No live model or external service is used.

## Next
1. Wait for GitHub Actions `verify` CI on the v3 design PR and merge to `main` once green.
2. Define and approve the next release scope and acceptance criteria before expanding beyond the local-fixture slice.
