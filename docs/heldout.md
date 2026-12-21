# Held-out contributor guide evaluation

## Measured results

Two offline runs at `27e5d27` produced identical JSON on Windows, Python 3.11.9, AMD Ryzen 7 5825U, one ONNX intra-op thread. Wall times including interpreter and model startup were 11.77 and 11.34 seconds. The selected guides and license files total 339,111 bytes and the two tokenizers and three model graphs total 120,808,640 bytes, excluding environment overhead. No hosted inference or paid service. Peak memory and energy were not measured.

Across 691 candidate items, each method saw 20 answerable and 20 unsupported questions. Recall, coverage, abstention and accuracy below are also repository macro averages because the question counts are balanced. Unsupported fractions pool answers, followed by the unweighted mean of the twenty within-project rates. Invalid paths and invalid lines each occurred zero times for every method, with the same denominators as unsupported answers.

| Method | Recall | Coverage | Correct abstention | Accuracy | Unsupported / answered | Macro unsupported |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lexical | 18/20 | 26/40 | 13/20 | 31/40 | 8/26 | 22.5% |
| Intent forced | 19/20 | 40/40 | 0/20 | 19/40 | 21/40 | 52.5% |
| Intent | 18/20 | 29/40 | 10/20 | 28/40 | 11/29 | 30% |
| MiniLM | 18/20 | 40/40 | 0/20 | 18/40 | 22/40 | 55% |
| FLAN forced | 10/20 | 40/40 | 0/20 | 10/40 | 30/40 | 75% |
| FLAN cited | 10/20 | 40/40 | 0/20 | 10/40 | 30/40 | 75% |
| FLAN gated | 10/20 | 40/40 | 0/20 | 10/40 | 30/40 | 75% |

The native intent threshold removed ten unsupported answers and one correct Go answer, improving accuracy by 9/40 over forced intent. Lexical declined three more unsupported requests than intent with the same recall. Both cited pnpm's release-note instructions instead of its performance commit type. MiniLM found that type but missed the Home Assistant target branch and the Transformers installation command.

FLAN's citation check changed zero decisions because candidates were already exact extracts. The none option never won. For example, FLAN selected the same VS Code checklist item about duplicate reports for both the timing question and a fictitious reopening fee. This experiment cannot establish that citation validation prevents unsupported claims or that a larger generative reader would behave similarly.

## Reproduce

From the project root, use Python 3.11 in a separate environment. The application and test suite need none of these optional packages.

```sh
python -m venv artifacts/bench-env
. artifacts/bench-env/bin/activate
python -m pip install --only-binary=:all: -r benchmark/requirements.txt
python -m benchmark.inputs
export PYTHONPATH=src
python -m benchmark.run > artifacts/replay.json
python -c "import json; assert json.load(open('artifacts/replay.json')) == json.load(open('docs/results/heldout.json'))"
```

In Git Bash on Windows activate with `. artifacts/bench-env/Scripts/activate`. Only installation and cache preparation need networking. Preserve the environment and the ignored `artifacts/heldout` directory for offline use. Rerun the last three commands with networking disabled. A missing or changed blob fails closed. Compare parsed JSON since line endings may differ. Quantized kernels can vary by platform.

Before loading either model, the runner checks every repository key for uniqueness, reads the pinned terms and guide, and prepares the candidates. Each pair must contain one supported question and one unsupported question in either order. Unsupported questions require two null bounds and an empty string. Supported questions require a nonblank literal fragment within the annotated lines. Both annotations and predicted citations require integer line numbers, excluding booleans. Invalid annotations stop the run. Invalid predictions retain the existing path and line error categories.

## Selection and freeze

[Annotations](../benchmark/cases.json) and [model manifest](../benchmark/models.json) were committed with the [scorer](../benchmark/metrics.py) in `0791a2c`. Each source and terms pair gives the root path and SHA-256 of its exact bytes. Each case gives the question, inclusive one-based start and end, and the literal answer fragment required inside the cited extract. Null bounds mark an unsupported request relative to this guide. One positive and one deliberately unsupported request per project give equal weight to both decisions. No repository here was used for threshold selection. The existing fixture evaluation remains a tuning-set measurement.

Sampled distinct projects by convenience from public GitHub heads. Required permissive repository metadata and checked the pinned license texts. Read only regular root blobs (Git modes 100644 or 100755) via the Git trees and blobs APIs. Cache preparation downloads those exact bytes by digest without extracting archives, traversing repository paths, following repository symlinks or executing upstream code. The two Xenova conversions declare Apache-2.0 in their pinned model cards. ONNX Runtime receives verified bytes, with local tokenizer JSON and no remote model code.

Screening excluded missing, ambiguous or out-of-scope license metadata (including Node, NumPy and Grafana), unavailable names and missing root file pairs (including Express and Flask). Of 33 pairs retrieved, omitted React, Rust, Kubernetes, eslint-plugin-prettier, JupyterLab, Cargo and Mantine for sparse list evidence. Left out Arrow, Moby, TypeScript, Electron, Playwright and OpenTelemetry Go when selecting twenty distinct tasks. This favors English, list-heavy documentation, especially JavaScript projects. Guides may have appeared in model pretraining. Negative prompts often ask for implausible benefits or guarantees. One annotator, one positive per project, no independent adjudication. Alternate supporting lines may be penalized.

## Protocol

All methods see the same root CONTRIBUTING.md list items from Onboard's Markdown parser in file order. No gold text or positions enter ranking. This isolates top-one retrieval on contributor rules. It excludes other file types, multi-line synthesis, setup execution and free-form generation.

- Lexical and intent use the first output of unchanged `answer_question`, including its refusal threshold. Intent forced keeps the first highest scoring item even below threshold. With one evidence kind the intent bonus can change coverage but cannot change order.
- MiniLM ranks normalized mean-pooled token embeddings by cosine similarity, truncating at 256 tokens. It always selects one item.
- FLAN-T5-small ranks up to three MiniLM candidates and a none option using one decoder step and the letter logits. See the exact [prompt](../benchmark/networks.py). Forced selects the highest scoring real option. Cited checks the same choice for path, bounds and literal text. Gated also requires its logit to beat none. These are paired controls on identical responses. No gold-aware filtering.

A hit requires the annotated interval, answer fragment and an actual extract from that interval. A valid but irrelevant quote is unsupported. Path errors take precedence over line errors, then support is checked. A refusal on a positive is a miss. [Proof](results/heldout.json) records candidate counts and [line, outcome] pairs in case order for each repository and method. Macro entries are [mean, contributing repositories]. Recall divides hits by positives, abstention divides correct refusals by negatives, coverage divides responses by all prompts, and accuracy counts hits plus correct refusals over all prompts. Error rates divide by responses only, excluding zero-response repositories from their macro means.
