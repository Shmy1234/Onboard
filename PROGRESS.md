# Onboard progress

## Issue 20, 21 December 2026

- Reproduced recall 2.0 with two supported cases and a stub predictor. Boolean bounds also scored a hit.
- The runner now validates every pair and its source before constructing the models. Duplicate repository keys and malformed cases fail with context. Invalid predicted bounds count as line errors after path checks.
- All 28 focused tests passed. A malformed last repository stopped the runner before trial construction. With network connections blocked, the cached replay matched the complete [frozen report](docs/results/heldout.json) for 20 repositories and seven methods. No frozen inputs or scores changed.

## Next

Review the validation changes for #20. See [the protocol](docs/heldout.md) for replay steps and limitations.
