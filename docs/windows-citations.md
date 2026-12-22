# Windows citation check

## Reproduce from the project root

Use Windows x64 with Git for Windows, Edge, Python 3.11, Node 22+ and Windows tar. Run in PowerShell. Dependency installation and the first fetch of the pinned Python archive need network access. The checks themselves use disposable local Git data and loopback.

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
$env:NEXT_TELEMETRY_DISABLED = '1'
npm --prefix site ci --ignore-scripts
npm --prefix web ci
npm --prefix desktop ci
npm --prefix web run build
npm --prefix desktop run package
.venv/Scripts/python.exe -m pip wheel . --no-deps -w artifacts/issue22
$clean = Join-Path $env:TEMP ("Onboard wheel " + [guid]::NewGuid())
.venv/Scripts/python.exe -m venv $clean
& "$clean\Scripts\python.exe" -m pip install --no-index --no-deps (Get-Item artifacts/issue22/onboard-*.whl).FullName
& "$clean\Scripts\python.exe" -I -c "import onboard; print(onboard.__file__)"
node desktop/scripts/verify-zip.cjs "$clean\Scripts\onboard.exe"
$env:NODE_PATH = (Resolve-Path site/node_modules).Path
node scripts/import-ui.cjs
```

Run `npm --prefix desktop test`. For both site and web run `npm --prefix <directory> run lint`, `run typecheck`, `test` and `run build`. Run `npm --prefix web run format:check`. In Git Bash with the project venv active run `./verify --fast` and, for this approved workflow change, `GUARD_ALLOW_PROTECTED=1 ./verify --full`. The PR needs the protected-change label for the Windows job's site install and wheel setup.

## Measured on Windows x64

The [fixture](../scripts/citation-fixture.cjs) fixes the commit identity, timestamps and file bytes. The reference comes from finding a known literal command in `git show <revision>:README.md`. Neither engine supplies the expected location. The commands are text only.

| Revision | Visible source | Exact text |
| --- | --- | --- |
| `10323b34ca7adc40d0305ef73343e1d7fc1cdd64` | README.md, 4 through 4 | `npm ci` |
| `32282d7d751f70cd17b4813e85fccd03f5993f2a` | README.md, 6 through 6 | `npm install` |
| `26078d360f2ad24bc00d8d0760caf8f23b348d58` (second folder) | README.md, 4 through 4 | `npm run setup` |

The [ZIP check](../desktop/scripts/verify-zip.cjs) asks "How do I install and set up the project?" and opens source 1. It compares the statement, source path, inclusive range, text and full revision with the object and the installed CLI. Before the fix, the dirty refusal left three elements in the DOM, the answer section, source button and excerpt. The regression requires zero and checks that the commit and push control disappear. It covers restoring and asking again, "Which planets support penguins?" (abstention), advancing HEAD, staging a change, removing Git from the app process PATH and selecting another repository. All changes happen in one window.

The [browser check](../scripts/import-ui.cjs) repeats the first revision in Edge using the directory chooser, a rejected edit and a restored reimport. It inspects the highlighted line, location and full revision. A rejected import retains the previous snapshot. The browser compares working files to the index and cannot detect staged differences from HEAD. See [import limits](web-import.md).

SHA-256 for this run with Node 26.13.1 and Python 3.11.9 follows. Archive timestamps can change on rebuild.

- Onboard-win32-x64.zip `ebe9f4edc67a135e713f5d61c7f7685afa6d4ba7ca7a915215c19404cfcc837e`
- onboard-0.1.0-py3-none-any.whl `3be7bb41b4db2b4f1d293eca220addee47d8eb442b30e7ff78ae9ed9c2eedbe9`

## Boundaries

The ZIP contains the main process, preload and Python. The site supplies the renderer separately. The [loopback harness](../desktop/scripts/renderer.cjs) bundles the real DesktopBridge, Button and CitedAnswer components from this checkout without the authenticated Next.js shell or site styles. The ZIP digest alone does not identify the renderer. The app runs outside the checkout with an isolated profile, spaces in the path, System32 and the Git directory on PATH, no Python override and no smoke folder. Playwright replaces the native dialog response in memory. The test checks visibility, sandbox, isolation, absence of Node globals and rejection before selection. No sign-in, production site, upload, native picker automation, OS-level Git installation or clean VM was tested. The single-line fixture does not measure general answer quality.

## Five interview questions

1. **Why check Git objects independently?** Both clients can agree on the same wrong line. [The fixture](../scripts/citation-fixture.cjs) reads the committed blob and computes the line before invoking either client.
2. **When should evidence disappear?** [DesktopBridge](../site/src/components/ai/DesktopBridge.tsx) clears on submission and successful selection. A cancelled picker keeps the current folder. The busy state prevents a pending answer from crossing a folder change.
3. **What keeps the dialog adapter from authorizing arbitrary folders?** [The main process](../desktop/src/main.js) still checks the sender origin and grants only the dialog result. [FolderAllowlist](../desktop/src/cli-bridge.js) rejects an unselected path before Python starts.
4. **Why can staged changes pass browser import?** [Local import](../web/src/lib/localImport.ts) compares files with the index. [The CLI](../src/onboard/cli.py) also checks repository status against HEAD.
5. **What does a correct citation prove?** [The scorer](../benchmark/metrics.py) separates location from support. In the [held-out evaluation](heldout.md) every intent citation pointed to a real line, yet 11 of 29 responses lacked support.
