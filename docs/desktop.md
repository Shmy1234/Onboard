# Desktop (Electron)

The packaged app loads the configured site's Ask page. The site requires a session. The local question runs through bundled Python. Device sign-in and Push to Library are separate network operations. The fallback page reports connection problems.

- The window uses context isolation, sandboxing and disabled Node integration. The main process checks the sender origin and the session's folder allowlist before invoking the CLI without a shell.
- A local request clears the previous answer. A dirty working tree or staged difference produces a refusal. Commit or safely set aside changes before retrying. Selecting a new folder clears the previous result.

## Which files can supply evidence?

Desktop runs the CLI's `ask` command. For a Git root, `brief`, `evaluate` and `ask` check status, resolve HEAD once and list that commit's tree. Only regular blobs qualify, including executable files. Links and submodules supply no evidence. Git replacement objects are disabled. A later edit or commit cannot change the selected blobs. Status and HEAD resolution are separate operations, so this does not guarantee the checkout stays clean or HEAD stays current.

Use Git with `cat-file --batch-command` support and a complete local checkout. Missing Git, failed commands, unavailable blobs or invalid UTF-8 in selected paths cause a refusal. Restore access and retry. Bytes that are not valid UTF-8 inside a text file appear as U+FFFD, so one legacy file no longer blocks the repository. A cited line containing them differs from the file. The engine buffers selected text in memory. Setup commands and TODOs trim surrounding whitespace, rules omit list markers and directory entries identify an example path. Line numbers count LF boundaries from 1.

At a Git root, `--commit` must equal the full resolved ID. Git requests rebuild evidence even if `--db` contains rows for that ID, then replace those rows on successful extraction. Existing exports are unchanged. A folder without a `.git` entry can be used as a fixture with an explicit `--commit` label. Fixture mode reads local files and can reuse saved answers' evidence. That label carries no Git verification.

## Run
```
cd desktop && npm ci
ONBOARD_PYTHON=<python with onboard installed> npm start
npm test
ONBOARD_PYTHON=<python> npm run smoke -- <absolute path to a clean git repository>
```
If npm blocks Electron's postinstall, run `npm install-scripts approve electron`. On this machine the installer left `dist/` empty; extracting the cached zip with `Expand-Archive` into `node_modules/electron/dist` and writing `electron.exe` to `path.txt` worked.

## Windows package (clean machine)
`npm run package` writes `desktop/out/Onboard-win32-x64/`:
- `Onboard.exe` with the app in `resources/app` (no Electron default app), the CPython 3.11.9 embeddable runtime in `resources/python`, where the `onboard` package is also placed, and `LICENSE` (Apache-2.0), `NOTICE`, `LICENSE.electron.txt` and `LICENSES.chromium.html`.
- The Python archive is fetched from python.org and checked against a pinned SHA-256. The packaged app uses the bundled Python unless `ONBOARD_PYTHON` is set.
- Requirement on the target machine: Git on PATH. Without it the engine reports `git_unavailable` and the renderer suggests checking PATH.
- Windows x64 only. `@electron/packager` was dropped because its zip extraction hung on Node 26 here. The script copies the already installed Electron runtime instead.

## Portable distribution
See the [packaged renderer, installed CLI and browser checks](windows-citations.md) for build commands, measured hashes, test boundaries and interview questions. The package script writes the ZIP and checksum in `artifacts/release`.

Distribute the ZIP with its checksum. See [the included instructions](../desktop/README-Windows.txt) for launch steps and runtime licenses. The archive is unsigned.
