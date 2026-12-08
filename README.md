# Onboard

An open-source contribution workspace that helps developers understand, set up and contribute to unfamiliar repositories, using evidence from each repository's own code, documentation and history.

## Problem

Contributing to an unfamiliar open-source project means learning its architecture, configuring its development environment, finding a suitable issue, following its conventions and responding to maintainer feedback. General-purpose coding agents can read source code but usually lack a repository's contribution rules and the history of its past engineering decisions.

## Target Audience

First-time and experienced open-source contributors, students, maintainers, and engineering teams onboarding developers to a new codebase. The product is contributor-first.

## Proposed Solution

A workspace with three engines and three autonomy modes:

- **Repository Intelligence Engine:** indexes code, documentation, contribution policies, issues, pull requests and review feedback, recording each piece of evidence with its source, revision and confidence.
- **Environment Engine:** resolves dependencies deterministically first, then verifies that the project builds and its tests run in an isolated environment.
- **Contribution Verification Engine:** checks a proposed change against the repository's explicit rules, tests, lint configuration and PR conventions.
- **Modes:** *Learn* (explain only), *Assist* (suggest and draft) and *Execute* (implement, test and prepare a contribution). Every public GitHub action requires explicit user approval, and explicit repository policies (AI contribution policies, CLA/DCO) always override inferred preferences.

## Core Technical Contribution

A versioned repository knowledge store with provenance, hybrid lexical, dense and graph retrieval, and context assembly under fixed token budgets, combined with deterministic, independently verified environment setup.

## Planned Technology

- **Required core:** TypeScript, Python, PostgreSQL with pgvector or SQLite, GitHub REST/GraphQL APIs, MCP, GitHub Actions, Playwright.
- **Interfaces:** CLI or web first; Electron desktop and React Native (Expo) mobile come later.
- **Optional extensions:** real-model agent runs through permitted access; post-training experiments on online GPU compute.

## Research Direction

Does structured historical repository intelligence improve contribution success and policy compliance under identical models, token budgets and execution environments? Planned baselines are a coding agent without repository history, source-only context, lexical RAG, vector RAG, a large-context agent, existing environment-setup tools and EnvBench tasks.

## Development Status

**Planning.** No implementation exists yet. Specifications and architecture are being finalized.

## Roadmap

1. Repository ingestion and evidence retrieval on a small, licensed public-repository benchmark.
2. Deterministic environment setup and verification in a permitted remote development environment.
3. Contribution verification and the Learn/Assist modes (CLI or web).
4. Execute mode with external agent integrations and explicit approval gates.
5. Benchmark against baselines; engineering report and paper.
6. Desktop and mobile interfaces.

## Portfolio

[sahilregonda.com/onboard](https://sahilregonda.com/onboard) (planned; this page does not exist yet).
