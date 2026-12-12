# Web: local repository import

The user picks a folder with the browser's directory picker. All processing happens in the page and no file leaves the device. Nothing is fetched except the app's own static data.

- Commit: `.git/HEAD`, loose refs or `packed-refs`.
- Verification: `.git/index` (versions 2 and 3) is parsed. Every visible tracked file must hash to its index blob id (CRLF checkouts of LF blobs are accepted). Modified or deleted tracked files return `stale_evidence`. Untracked files are left out of the evidence instead of being cited.
- Not checked in the browser: staged changes that differ from HEAD (needs tree objects), index version 4 (rejected as `unreadable_git`), linked worktrees and submodules.
- Extraction is a TypeScript port of `extract.py`. Tests assert identical evidence, ids and excerpts against the Python export for both fixtures.
- Limits: 20,000 files and 2 MiB per tracked file (larger tracked files are reported as not verified).
