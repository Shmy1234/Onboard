# Upstream audit (2026-12-12)

Pinned SHAs come from `../.plans/build/upstream/*.json`. Sources were read at those SHAs. No code was copied.

| Upstream | License | Files / functions read | Dependencies, compute | Activity | Decision |
|---|---|---|---|---|---|
| JetBrains-Research/EnvBench | from cached metadata | `evaluation/main.py` (Docker container run with timeout, per-language image, log streaming), `evaluation/pyproject.toml` | hydra-core, docker; needs a Docker host per repository | active, not archived | Benchmark later: use the idea of isolated, timed setup verification per repository. Defer: Docker is not on the CPU-only local path. |
| octobox/octobox | from cached metadata | `app/models/notification.rb` (`mark_read`, `mute`, `archive`, GitHub sync with concurrency limit), `Gemfile` | Rails, Postgres, Redis, Octokit; server plus GitHub token | active, not archived | Defer: issue triage needs GitHub access, which this release excludes. Reference for later local-first issue state (unread, muted, archived). |

## Contracts and invariants for this release
- Evidence comes only from files that resolve inside the imported repository root. Symlinks that resolve outside are ignored, both for README/CONTRIBUTING and for the source tree.
- Every evidence item carries repository, commit, path and line. Answers cite evidence or abstain.
- No network modules in the package (`tests/test_no_external_effects.py`).

## Test plan
- `tests/test_extract.py::test_external_symlinks_are_not_evidence`: temporary repository with symlinks to an outside file for README, CONTRIBUTING, a source file and a directory whose only file is a link. Skips where the OS refuses symlinks (Windows without Developer Mode); runs in Linux CI.
- Next: reject a stored brief whose commit differs from the requested one.
