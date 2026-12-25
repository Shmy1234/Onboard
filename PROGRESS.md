# Onboard progress

## Non-UTF-8 files, 25 December 2026

At 815e27f one committed Latin-1 Python file made brief exit 3 with "Cannot read committed evidence". Commit 1872890 read the same repository. Text blobs now decode with U+FFFD replacement, matching folder fixtures. Paths that are not UTF-8 still refuse. The new CLI regression failed before the change. See [desktop limits](docs/desktop.md).

## Issue 34, 22 December 2026

On WSL Linux under /tmp with Git 2.43 and core.filemode enabled, the mixed-mode test failed at line 201. Git reported a 100755 to 100644 change for pkg/a file.py and brief exited 3. Checking out the executable from the index alongside the link restored a clean working tree and brief exited 0. The test now checks all four committed modes and clean status before the existing evidence and LF line assertions.

The Windows Git Bash baseline passed. WSL lacked pytest, so the Linux check ran the fixture and test function directly with the production CLI.

## Issue 32, 21 December 2026

Git-backed brief, evaluate and ask now check status, resolve HEAD once and read regular blobs from that tree. Desktop uses the same ask command. Git-backed answers rebuild evidence and replace old SQLite rows. Explicit fixture labels, browser index snapshots and frozen research remain separate.

## Reproduction and verification

Before the fix, the installed wheel and extracted Python from issue 31 both cited an ignored README at 1534585 and a hidden edit at 121b7d2. Git showed only .gitignore in the first tree and npm update instead of npm test on line 4 in the second. Both new CLI regressions failed on main.

All 16 focused tests in tests/test_stale.py passed across two runs. They cover a commit and edit during extraction, an unavailable blob with cached rows, a poisoned row at the same commit, failed Git commands, links, submodules, executable files and retries. The mixed-mode fixture checks LF numbering after a Unicode separator. All 11 desktop unit tests passed.

The Windows ZIP check compares the offline-installed wheel and visible citations with Git paths and blob bytes. See [Windows checks](docs/windows-citations.md) for the same-window sequence and [desktop limits](docs/desktop.md) for Git requirements and memory use. The local renderer uses a simulated folder dialog. No hosted session, publishing or model rerun.
