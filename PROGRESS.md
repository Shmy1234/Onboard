# Onboard progress

## Issue 31, 21 December 2026

The README and browser guide now explain how to check a desktop excerpt against the reported Git blob. Desktop labels working-tree text with the HEAD it observed. Files can change after the status check. No engine behavior changed.

Before editing, a fresh wheel and the Python runtime extracted from the Windows ZIP both reported README.md line 4 with empty Git status in two disposable repositories.

- At 1534585 the citation said npm update. The commit tree contained only .gitignore.
- At 121b7d2 the citation said npm test. Git showed npm update at line 4 of the tracked README marked assume-unchanged.

Both engines returned stale_evidence (exit 3) for ordinary unstaged and staged edits. Restoring the file and index recovered npm ci at 10323b3. Committing the edit yielded npm update at 4b83561. Both matched git show. The Edge import check again preserved the staged snapshot ID after commit.

## Issue 28, 21 December 2026

The README opening and highlights now distinguish browser index snapshots, desktop HEAD attribution and demo fixture digests. The staged example explains which command each interface can cite and how to retry.

## Reproduction and verification

Before editing, the Edge import check cited README.md line 4 as npm update while Git still showed npm ci at HEAD. Committing the same index preserved the snapshot ending 567a0911ac33. In a separate disposable checkout, the Python CLI cited npm ci at 10323b3, rejected the staged edit with stale_evidence (exit 3), then cited npm update at 4b83561. Both clean citations matched git show at line 4.

On Windows, a fresh source export with Python 3.11.9 and Node 26.13.1 ran the documented venv setup, web npm ci, build and demo.ps1. The page and entry module returned HTTP 200. The [Edge check](scripts/import-ui.cjs) covers invalid folders, dirty rejection, restore, staged citations and reimport after commit. Clipboard writes are intercepted.

All 33 README link targets are tracked files. All eight contributor command blocks match main. Recounting the [frozen responses](docs/results/heldout.json) across 20 guides confirmed 18 hits for both rankers, 10 correct refusals for intent versus 13 for lexical, and 11 unsupported answers among 29 intent answers. No model rerun or tuning.
