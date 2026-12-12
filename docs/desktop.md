# Desktop (Electron)

Local-only shell over the Python CLI. No network access, no credentials.

- Security: `contextIsolation`, `sandbox`, no `nodeIntegration`, strict CSP, navigation and new windows blocked, all permission requests denied. The renderer reaches two IPC calls only: pick a folder, ask a question.
- A question can only target a folder chosen through the native dialog in the same session (`FolderAllowlist`). The CLI runs through `execFile` without a shell, with a minimal environment, 60 s timeout and an 8 MiB output cap.
- Exit code 3 from the CLI (dirty tree, non-repository, commit other than HEAD) is shown as "Not answered: stale_evidence".

## Run
```
cd desktop && npm ci
ONBOARD_PYTHON=<python with onboard installed> npm start
npm test
ONBOARD_PYTHON=<python> npm run smoke -- <absolute path to a clean git repository>
```
If npm blocks Electron's postinstall, run `npm install-scripts approve electron`. On this machine the installer left `dist/` empty; extracting the cached zip with `Expand-Archive` into `node_modules/electron/dist` and writing `electron.exe` to `path.txt` worked.
