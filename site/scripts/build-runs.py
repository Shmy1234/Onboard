import json
import sys
from dataclasses import asdict
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
ROOT = SITE.parent
sys.path.insert(0, str(ROOT / "src"))

from onboard.evaluation import cited_locations, evaluate_qa, load_qa_cases, score  # noqa: E402
from onboard.export import (  # noqa: E402
    QA_LABEL,
    content_digest,
    qa_report,
    repository_payload,
    retrieval_config,
)
from onboard.extract import extract_evidence  # noqa: E402
from onboard.qa import answer_question  # noqa: E402

FIXTURES = ROOT / "tests" / "fixtures"
OUT = SITE / "data" / "runs"
MODES = {"intent": True, "lexical": False}


def write(run: dict) -> dict:
    (OUT / f"{run['id']}.json").write_text(json.dumps(run, indent=1) + "\n", encoding="utf-8")
    keys = ("id", "kind", "title", "repository", "commit", "settings", "metrics")
    return {k: run[k] for k in keys}


def answer_runs(name: str, cases: list, evidence: list, commit: str, by_id: dict) -> list[dict]:
    entries = []
    for index, case in enumerate(cases):
        for mode, use_intents in MODES.items():
            answer = answer_question(case["question"], evidence, use_intents)
            predicted = cited_locations(case["question"], evidence, use_intents)
            expected = list(case["expected"])
            metrics = {"citations": len(answer.statements), "abstained": answer.abstained}
            if expected:
                result = score(predicted, expected)
                metrics |= {"precision": result.precision, "recall": result.recall}
            else:
                metrics |= {"correct_abstention": answer.abstained}
            cited = [i for s in answer.statements for i in s.evidence_ids]
            entries.append(
                write(
                    {
                        "id": f"ask-{name}-{index + 1:02d}-{mode}",
                        "kind": "answer",
                        "title": case["question"],
                        "repository": name,
                        "commit": commit,
                        "settings": {"mode": mode, "question_index": index + 1},
                        "metrics": metrics,
                        "label": QA_LABEL,
                        "payload": {
                            "question": case["question"],
                            "statements": [
                                {
                                    "section": s.section.value,
                                    "text": s.text,
                                    "evidence_ids": list(s.evidence_ids),
                                }
                                for s in answer.statements
                            ],
                            "cited": [by_id[i] for i in cited],
                            "predicted": list(predicted),
                            "expected": expected,
                        },
                    }
                )
            )
    return entries


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for stale in OUT.glob("*.json"):
        stale.unlink()
    gold = json.loads((FIXTURES / "qa_gold.json").read_text(encoding="utf-8"))
    brief_gold = {"sample_repo": json.loads((FIXTURES / "gold.json").read_text(encoding="utf-8"))}
    report = qa_report(FIXTURES, gold, brief_gold)
    entries = []
    for name, cases in gold.items():
        folder = FIXTURES / name
        commit = content_digest(folder)
        evidence = extract_evidence(folder, name, commit)
        payload = repository_payload(folder, name, [c["question"] for c in cases])
        kinds: dict[str, int] = {}
        for item in evidence:
            kinds[item.kind.value] = kinds.get(item.kind.value, 0) + 1
        files = sorted({e.path for e in evidence})
        entries.append(
            write(
                {
                    "id": f"repo-{name}",
                    "kind": "repository",
                    "title": name,
                    "repository": name,
                    "commit": commit,
                    "settings": {"commit_kind": payload["commit_kind"]},
                    "metrics": {
                        "evidence": len(evidence),
                        "statements": len(payload["brief"]["statements"]),
                        "files": len(files),
                        "questions": len(cases),
                    }
                    | {f"kind_{k}": v for k, v in sorted(kinds.items())},
                    "label": "extracted from the committed fixture folder",
                    "payload": {
                        "brief": payload["brief"],
                        "excerpts": payload["excerpts"],
                        "questions": [c["question"] for c in cases],
                        "files": files,
                    },
                }
            )
        )
        by_id = {e["id"]: e for e in payload["brief"]["evidence"]}
        entries.extend(answer_runs(name, cases, evidence, commit, by_id))
        loaded = load_qa_cases(cases)
        for mode, use_intents in MODES.items():
            qa = asdict(evaluate_qa(loaded, evidence, use_intents))
            repo_report = report["repositories"][name]
            mode_label = "intent-aware" if use_intents else "lexical-only"
            entries.append(
                write(
                    {
                        "id": f"eval-{name}-{mode}",
                        "kind": "evaluation",
                        "title": f"{name} evaluation, {mode_label}",
                        "repository": name,
                        "commit": commit,
                        "settings": {"mode": mode},
                        "metrics": qa,
                        "label": QA_LABEL,
                        "payload": {"brief": repo_report.get("brief") if use_intents else None},
                    }
                )
            )
    manifest = {"label": QA_LABEL, "retrieval": retrieval_config(), "runs": entries}
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {len(entries)} runs to {OUT.relative_to(ROOT).as_posix()}")


if __name__ == "__main__":
    main()
