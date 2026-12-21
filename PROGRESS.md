# Onboard progress

## Issue 16, 21 December 2026

- Branch `issue-16-heldout` adds an optional CPU benchmark. The site, desktop application, Python engine, base dependencies and existing gates are unchanged.
- Questions, model pins and scoring froze at `0791a2c`. The runner froze at `27e5d27`. Two cached runs and a fresh download replay matched. See [results and commands](docs/heldout.md).
- Lexical and intent each found 18/20 annotated lines. Lexical refused 13/20 unsupported prompts and intent refused 10/20. FLAN's none option never won. A valid citation alone did not ensure relevant evidence.
- The nine benchmark tests pass locally. Run Git Bash `./verify --fast` before commits and `./verify --full` before a PR. The web suite was outside this evaluation.

## Next

Review the frozen evidence and the negative cases. Further tuning requires a separate evaluation set. This benchmark does not establish general repository or free-form answer quality.
