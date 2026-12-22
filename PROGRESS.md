# Onboard progress

## Issue 27, 21 December 2026

The Windows review of #26 recorded two 49/50 runs (staged edit 5,575 ms and commit recovery 5,718 ms) followed by 50/50. On clean main 973f3e6, the first fresh web install here failed earlier. Template setup exceeded the 10 s hook limit (14.60 s suite, 35 passed, 15 skipped).

Two alternating rounds in disposable repositories timed Git via PATH and the same installation's ucrt64/bin/git.exe using Node execFileSync. Each round per executable ran version, init, add, commit, add after editing README, cat-file --batch, commit, pack-refs and rev-parse. Median wall time across 18 calls was 3,792 ms via PATH and 2,032 ms direct. Version alone took 5,482/3,690 ms via PATH and 2,002/2,555 ms direct. Python verification overlapped the first samples. Host contention varies, so these measurements cannot guarantee a deadline.

[Import tests](web/src/lib/localImport.test.ts) resolve the Windows binary once via git --exec-path, keeping PATH on other platforms, explicit GIT_EXEC_PATH or missing binary. Isolated setup hooks stage the README or notes or pack refs before the corresponding test. Each test body runs at most one Git command. The 5 s test and 10 s hook limits still apply separately. A single slow launch can still time out. Node hashes the expected files independently for clean, changed, added and deleted paths. Recovery compares the entire staged and committed brief.

## Verification

From web, three successive npm ci and npm test pairs passed 50/50 in 53.63, 44.72 and 48.66 seconds of Vitest time. No retries, configuration changes or worker limits. The [Edge harness](scripts/import-ui.cjs) checks Git blob IDs, dirty refusal, restore and post-commit recovery. Desktop and production code remain unchanged.
