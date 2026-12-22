# Onboard progress

## Issue 25, 21 December 2026

The failing real Git regression showed npm update in the browser under a HEAD that contained npm ci. Local imports now identify the indexed paths and blobs with a local snapshot ID. The browser validates refs and compares visible files with the index. It cannot prove HEAD, even after a commit.

The [Edge check](scripts/import-ui.cjs) matched clean and staged citations to independent Git blob IDs, retained the previous snapshot on a dirty retry and recovered after commit and packing refs. Copy excerpt includes the snapshot and location. Tab links are session navigation. The [import guide](docs/web-import.md) covers limits and interview questions.

The first web suite run exceeded the unchanged five-second limit for staged modification and packed refs. The staged case timed out again on retry. It now reads the commit and README together with Git cat-file --batch. The previous handoff also recorded a packed-ref timeout. Desktop, fixture exports, protected paths and frozen research inputs remain unchanged.

## Next

Review the browser provenance change for #25. No deployment or release.
