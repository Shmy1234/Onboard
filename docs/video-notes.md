# Video notes

## Demo command

From a clean clone on Windows:

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.venv\Scripts\python.exe -m pip install -e .
.\demo.ps1
```

`demo.ps1` (or `./demo.sh`) regenerates `web/public/data` and `docs/results/qa-eval.json` from the two fixture repositories, installs the web dependencies if needed and opens the Vite dev server. Record at a 1440 px wide window.

## Click path

1. Ask view for `sample_repo`. Point at the "No question yet" state: one cited example and one abstention example, both taken from the hand-written gold set.
2. Evidence replay below the examples. Press Play. It moves from Question to Excerpts to Answer for "Where is the source code?" and stops on its own. Press Reset, then Step once to hold the Excerpts frame.
3. In the Excerpts frame, click the `src/calc.py` citation. The source inspector opens on the cited line with the commit id. Press Escape; focus returns to the citation.
4. Click the "Abstention" example, "How is the project deployed to production?". Onboard returns no answer because no evidence supports one.
5. Type "How do I run the tests?" and press Enter. Open the first citation chip to show the README line it came from.
6. Checklist, Brief and Evidence tabs, briefly: every item links back to a file, line and commit.
7. Evaluation tab. Read the measured numbers below, including the lexical-only ablation.

## Numbers to say on camera

All are measured, on two small hand-written fixture repositories, with retrieval settings tuned on the same questions. Say that they are optimistic and not a benchmark. Source: `python -m onboard evaluate-qa`, committed as `docs/results/qa-eval.json`, shown in the Evaluation tab and the README Results table.

| Number | Label | Source field |
| --- | --- | --- |
| Recall of expected citations 0.79 on both fixtures | measured | `repositories.*.qa.recall` |
| Precision of cited locations 0.65 (sample_repo) and 0.66 (notes_repo) | measured | `repositories.*.qa.precision` |
| Abstains on all 4 unanswerable questions (1.00) | measured | `repositories.*.qa.abstention_accuracy` |
| Lexical-only ablation: recall and precision 0.29 | measured | `repositories.*.qa_lexical_only` |
| Question set: 14 answerable, 4 unanswerable | count | `tests/fixtures/qa_gold.json` |

Also true and checkable: no model is called and nothing touches the network.

## Design idea to highlight

Cite or abstain. Every answer is a ranked set of evidence lines with a path, line range and commit, and the brief builder rejects any statement that does not cite stored evidence. When nothing relevant exists, Onboard says so instead of guessing. The evidence replay shows this directly: one question, the exact source lines it drew from, and the answer built only from them.
