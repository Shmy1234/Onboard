# Onboard

Ask an unfamiliar repository how to get started and get answers that cite file, line and commit, or no answer at all.

## Problem

A new contributor cannot quickly tell how to set a project up, which rules apply to a pull request, how the code is laid out or where to begin. Summaries that are not tied to the source cannot be trusted. Onboard extracts evidence deterministically from the repository, answers questions only from that evidence, and abstains when there is none.

![Ask view with a cited answer and the source excerpt panel open](docs/images/ask-dark.png)

[Light theme](docs/images/ask-light.png) · [375 px mobile view](docs/images/ask-mobile.png)

## What it does

- Extracts evidence (setup commands, contribution rules, directories, TODO markers) from a local folder at a commit, with path, line range, authority and confidence.
- Stores evidence in SQLite keyed by repository and commit; the same commit always gives the same evidence.
- Builds a four-section brief and rejects any statement that does not cite existing evidence.
- Answers free-text questions with ranked, cited evidence lines; abstains when nothing is relevant.
- Evaluates answers against hand-written gold citations.
- Web app: repository picker, questions with cited evidence and a source excerpt panel, an onboarding checklist saved per commit, evidence browser, evaluation view, dark and light themes.
- Evidence replay on the empty Ask view: a three-step play, pause, step and reset walk-through of one recorded fixture answer, from question to cited source lines to answer. It stops when offscreen and shows static frames under reduced motion.

No model is called and nothing touches the network.

## Architecture

```mermaid
flowchart LR
  Folder[Repository folder] --> Extract[extract]
  Extract --> Evidence[(SQLite evidence store)]
  Evidence --> Brief[brief builder: citation check]
  Evidence --> QA[qa: ranked, cited answers]
  QA --> Eval[evaluation vs gold]
  Brief --> Export[export-web JSON]
  QA --> Export
  Eval --> Export
  Export --> Web[React web app]
  Web --> RetrievalTS[TypeScript retriever, parity-tested against Python]
```

Details: `docs/architecture.md`, `docs/spec.md`.

## Quick start

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.venv\Scripts\python.exe -m pip install -e .
.\demo.ps1
```

`demo.ps1` (or `./demo.sh`) regenerates the demo data and the evaluation from the two fixture repositories and starts the web app. CLI:

```powershell
onboard ask tests/fixtures/sample_repo "How do I run the tests?" --commit abc123
onboard brief tests/fixtures/sample_repo --repository sample --commit abc123 --db evidence.db
onboard evaluate-qa --fixtures tests/fixtures --gold tests/fixtures/qa_gold.json --brief-gold sample_repo=tests/fixtures/gold.json
```

Checks: `./verify --fast`, and in `web/`: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Results

Produced by `python -m onboard evaluate-qa` (committed as `docs/results/qa-eval.json`). Measured on two small hand-written fixture repositories, 14 answerable and 4 unanswerable questions I wrote myself. The retrieval weights and thresholds were chosen while looking at these same questions, so the numbers are optimistic and are not a benchmark claim.

| Retrieval | Recall of expected citations | Precision of cited locations | Abstains on unanswerable | Status |
|---|---|---|---|---|
| Intent-aware (shipped) | 0.79 (both fixtures) | 0.65 and 0.66 | 1.00 | measured |
| Lexical overlap only (ablation) | 0.29 | 0.29 | 1.00 | measured |
| Brief setup steps vs gold (sample_repo) | 1.00 | 1.00 | n/a | measured |
| Brief contribution rules vs gold (sample_repo) | 1.00 | 1.00 | n/a | measured |

## Limitations

- Two fixtures, one hand-written gold set; no 8-repository benchmark yet.
- Retrieval is lexical with intent words; paraphrases and synonyms it does not know are missed (recall is 0.79 on its own tuning set).
- Local folders only; no GitHub fetching, no model summaries, no Electron or mobile app.
- The commit id in the demo is a content digest of the fixture folder, not a git commit.

## Status

v0.1 local-fixture slice. Measured locally on Windows: 75 Python tests and 35 Vitest tests pass; web formatting, lint, typecheck and production build pass. All five views plus cited-panel and abstention states were checked at 1440 px and 375 px in light and dark themes with no document overflow and no axe WCAG A/AA violations across 28 scans. The evidence replay was checked in the production build for exact-line navigation, focus restoration, stopping offscreen and reduced motion, with no axe violations at 1440 px and 375 px in both themes. These checks do not establish accessibility conformance.

The broader first-release roadmap remains unimplemented. See `PROGRESS.md` for the verified scope and limitations.
