# Onboard: context
## Delivery contract
- Web + desktop. Open directly in the working tool. No marketing homepage.
- Release scenario: Import a local repository, answer with commit-scoped citations, reject stale evidence.
- Use this repository's own ignored .env. Keep the CPU fixture runnable without paid services.
- Verify failure handling, clean install, packaging and online CPU execution. Record commands and gaps in PROGRESS.md.
## Purpose
Contributors need to understand unfamiliar repositories, contribution rules and development environments. Onboard serves students, contributors, maintainers and teams through repository intelligence backed by retrievable evidence.
## Required release
- TypeScript/Python repository intelligence and evidence retrieval.
- Deterministic setup verification in a permitted remote development environment.
- A small benchmark of licensed public repositories.
- Web and desktop are required.
## Optional extensions
- Optional: real-model contribution agents through permitted model access.
- Optional: React Native companion and CLI.
- Optional: MCP integrations, contribution tracking and checkpointed execution.
- Optional: online GPU post-training using verified outcomes.
## Out of scope
- Public GitHub actions without explicit user approval.
- Automated contribution spam or actions that violate repository policies.
- Mandatory paid models, GPUs or local heavyweight builds.
- Claims that replayed agent responses prove real-model integration.
## Stack
- TypeScript and Node.js for repository workflows and the CLI or web interface.
- Python for repository analysis, retrieval and benchmark evaluation.
- Candidate: SQLite for lightweight versioned evidence storage.
- Optional technologies: Electron for desktop; React Native/Expo for mobile; MCP for agent integration.
- Optional technologies: PyTorch/Hugging Face for post-training experiments.
## Engineering constraints
- Provide online CPU development, installation, tests, benchmarks, packaging and demonstration.
- Start with the unverified planning envelope of 2 vCPUs, 4 GB RAM and 10 GB storage.
- Use GitHub Actions for builds, tests, benchmark smoke tests and release packaging.
- Use deterministic manifests, isolated execution and independent setup checks.
- Respect explicit repository instructions, AI policies, CLA/DCO and maintainer rules.
- Keep private contributor memory separate from public repository evidence.
- Use licensed fixtures; require no incremental spend and provide fixtures when services are unavailable.
## Evidence rules
- Record evidence source, revision, authority and confidence.
- Label real-model runs, replay tests and simulated responses separately.
- Measure setup success, retrieval quality and actual model costs under equivalent budgets.
- Report repeated paired measurements and variation; shared CI timing is not headline evidence.
- Existing implementation. Verify from a clean install before any release claim.
## Key risks
- Real-model access is undecided.
- Historical repository information can conflict with current explicit policies.
## Open questions for the owner
- Which permitted real-model access route should be used?
- Which online environment and fallback can support the complete workflow at no mandatory cost?

- 2026-12-12: extraction excludes symlinks that resolve outside the repo; upstream audit in docs/research/upstream-audit.md. Next gate: Linux CI run of the symlink test, then stale-commit rejection.
- 2026-12-12: stale evidence rejected (exit 3); Electron desktop shell with clean-install end-to-end smoke. Next gate: desktop packaging and CI coverage of desktop/, then web local import.
- 2026-12-12 round 3: web local import (in-browser, index-verified), Windows desktop package with bundled Python and LICENSE/NOTICE, apps.yml CI. Next gate: run CI on GitHub, then browser accessibility check of import and a signed installer.
