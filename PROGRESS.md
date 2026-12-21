# Onboard progress

## Issue 18, 21 December 2026

- Git Trace2 showed the fixture commit starting detached automatic maintenance. Its lock could disappear while the test enumerated Git metadata.
- Every temporary Git command now sets maintenance.auto=false for that process. Each import test copies a clean committed template, including the entire Git directory and working tree. The walker still reports filesystem errors.
- The regression checks Git's effective setting. Existing checks still exercise HEAD, packed refs, unsupported indexes, missing metadata, modified and deleted files, untracked files and CRLF checkouts.
- Repeated web runs passed all 45 tests. All 11 desktop tests and the Electron smoke test passed against a clean local clone. The production importer and benchmark are unchanged.

## Next

Review the fixture fix for #18. The previous benchmark results and limitations remain in [the held-out report](docs/heldout.md).
