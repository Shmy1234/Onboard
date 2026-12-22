# Web: local repository import

The user picks a folder with the browser's directory picker. All processing happens in the page and no file leaves the device. Nothing is fetched except the app's own static data.

- The browser requires a readable SHA-1 HEAD, detached or resolved through loose refs or `packed-refs`. It does not read commit trees. Even a clean import cites a **local index snapshot**. Staged additions and edits can appear, and staged deletions disappear.
- The full `local-index:` ID is the SHA-256 of UTF-8 JSON pairs of path and index blob ID, sorted by path (JavaScript string order). It covers all index entries, including excluded paths. It ignores timestamps, modes and commit history. Only visible tracked files are checked for matching bytes. The UI shows the last 12 hex digits and the source panel gives the full ID. Committing unchanged staged content preserves the ID and checklist progress.
- Local briefs and evidence carry `snapshot` instead of `commit`. Copied excerpts include the location and snapshot ID. Copy command gives just the command. Tab URLs select a view by name within this session and cannot share or restore a local citation. There are no local commit links or local JSON download. The CLI fixture export is separate.
- Verification: `.git/index` (versions 2 and 3) is parsed. Every visible tracked file must hash to its index blob id (CRLF checkouts of LF blobs are accepted). Modified or deleted tracked files return `stale_evidence`. Untracked files are left out of the evidence instead of being cited.
- Use a standard checkout with its own .git directory and regular files. Linked worktrees, split or sparse indexes, index v4, conflicted entries, submodules and symlinks are unsupported. The folder picker must expose Git metadata.
- Extraction is a TypeScript port of `extract.py`. Tests assert identical evidence, ids and excerpts against the Python export for both fixtures.
- Limits: 20,000 files and 2 MiB per tracked file (larger tracked files are reported as not verified).

Ask offers questions with supported answers from the imported snapshot. Reimport after changes. A rejected import leaves the last successful snapshot open. Desktop Ask rejects staged changes reported by Git, then resolves HEAD once and reads regular blobs from that tree. To verify a desktop excerpt, compare its cited lines with `git --no-replace-objects show <commit>:<path>` using the reported commit ID.

## Browser regression
From the root after building web, install Playwright with npm install --prefix artifacts/ui-tools playwright@1.66.0. Set NODE_PATH to the absolute artifacts/ui-tools/node_modules directory and run node scripts/import-ui.cjs. The test uses installed Edge on Windows or Chrome on Linux, starts a loopback Vite preview, drives the directory picker with a temporary Git checkout and closes the browser and preview. It checks keyboard focus, dirty rejection and recovery, then compares clean, staged and committed citations with IDs computed from Git. Clipboard writes are intercepted in the page. It does not exercise a screen reader.

## Interview questions

1. **Why did the old check pass?** Staging updated the README blob in the index. The working file matched that blob while HEAD still contained npm ci.
2. **What identifies a citation?** [Extraction](../web/src/lib/extract.ts) includes the full source ID in the evidence ID alongside the repository, path, line range, kind and text. A new indexed file can change the snapshot even when a cited line stays the same.
3. **Why keep checking refs?** [Git parsing](../web/src/lib/gitIndex.ts) verifies that the selected checkout has a resolvable reference. That check alone says nothing about which blobs the commit contains.
4. **How does recovery work?** [ImportRepository](../web/src/components/ImportRepository.tsx) only installs successful results. Dirty retries leave the prior snapshot available. Committing the staged files preserves their index identity.
5. **How is the UI checked independently?** The [Edge journey](../scripts/import-ui.cjs) asks Git for the fixture's indexed blob and checks the displayed ID and copied excerpt.
