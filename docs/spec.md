Status: draft, pending owner approval

# Onboard v0.1 base: onboarding brief with cited evidence

## Problem
A contributor opening an unfamiliar repository cannot tell quickly how to set it up, which rules apply to contributions, how the code is organised or where to start. Summaries that are not tied to the source cannot be trusted.

## Users and workflow
A contributor points Onboard at a local repository folder at a given commit. Onboard extracts evidence records (file, line range, commit, authority, confidence), stores them, and prints a brief with four sections: setup steps, contribution rules, architecture map, good first areas. Every statement in the brief cites at least one evidence record. The contributor reads the brief as text or JSON.

## Scope
- Required core (this base version): deterministic extraction from a local folder, SQLite evidence store keyed by repository and commit, brief builder with citation check, gold evaluation of setup steps and contribution rules, CLI with JSON output, on one small licensed fixture repository.
- First release: fetching public GitHub repositories, the 8-repository benchmark with pinned commits, replayed and optional live model summaries restricted to given evidence, TypeScript HTTP API, web app.
- Later: Electron local-folder app, Expo viewer, MCP, setup verification in a remote environment.

## Non-goals
- No GitHub or external service is contacted or written to.
- No model is called in this base version.
- No claim about benchmark quality: the fixture is one hand-written repository.

## Functional requirements
1. Extraction returns the same ordered evidence set for the same folder and commit.
2. Setup steps are the commands found in fenced code blocks under README headings named install, setup, getting started or development.
3. Contribution rules are the list items under headings in CONTRIBUTING.md.
4. The architecture map lists each top-level directory with a representative file as evidence.
5. Good first areas are files containing TODO markers, with the marker line as evidence.
6. Evidence has repository, commit, path, first line, last line, kind, text, authority and confidence; the evidence id is derived from those fields.
7. The store keeps evidence per repository and commit and returns it unchanged after a round trip.
8. The brief builder rejects any statement without an existing evidence id.
9. The CLI prints the brief as JSON and writes it to a file on request.
10. The evaluation reports precision and recall of setup steps and contribution rules against hand-written gold answers, labelled as measured on the fixture.

11. `onboard ask` answers a question from the stored evidence; each answer line cites an existing evidence id, and the answer is empty when no evidence scores at least the minimum.
12. `onboard evaluate-qa` scores cited file:line locations against hand-written expected citations (precision, recall, abstention accuracy), with a lexical-only ablation, labelled measured on fixtures.
13. The web app lets a contributor pick a repository, ask questions, read cited answers with the source excerpt, follow an onboarding checklist and read the evaluation; every view has loading, empty and error states.

## Nonfunctional requirements
Standard library only at runtime; CPU only; fits 2 vCPU, 4 GB RAM, 10 GB disk; no network; no ambient time or randomness in core logic.

## Success criteria
- Brief invariant: every statement cites evidence (acceptance test to be added by the owner under acceptance/, name: brief_statements_cite_evidence).
- Determinism: same folder and commit give identical evidence (determinism_same_commit).
- No external effects: no network module is imported by the package (no_external_effects).
- Gold evaluation on the fixture reaches precision and recall of 1.0 for setup steps and contribution rules (gold_setup_and_rules).

## Research hypothesis and evaluation protocol
Hypothesis: evidence-constrained briefs reach higher setup-step accuracy and zero unsupported claims compared with an unconstrained LLM summary of the README. Baselines, the 8-repository benchmark and repeated runs are first-release work; this base version only provides the gold scoring function and a fixture result labelled measured.

## Testing decisions
Seams: the extraction function over a folder, the brief builder, the CLI entry point. Tests use a committed fixture repository and an in-memory SQLite database. Good tests assert behaviour at those seams, not private helpers.

## Open questions
- Which public repositories form the benchmark and at which commits?
- Which model access route is used for summaries?
- Is the first interface the CLI or the web app after this base?
