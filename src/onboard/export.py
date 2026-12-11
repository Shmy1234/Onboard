import hashlib
import json
from collections.abc import Mapping, Sequence
from dataclasses import asdict
from pathlib import Path
from typing import Any

from onboard import qa
from onboard.brief import brief_to_dict, build_brief
from onboard.domain import Evidence
from onboard.evaluation import MEASURED_LABEL, evaluate_brief, evaluate_qa, load_qa_cases
from onboard.extract import extract_evidence

EXCERPT_CONTEXT = 3
DIGEST_LENGTH = 12
QA_LABEL = (
    "measured on 2 hand-written fixture repositories; "
    "retrieval settings were tuned on these same questions"
)


def content_digest(folder: Path) -> str:
    digest = hashlib.sha256()
    files = sorted(
        (p for p in folder.rglob("*") if p.is_file()),
        key=lambda p: p.relative_to(folder).as_posix(),
    )
    for path in files:
        digest.update(path.relative_to(folder).as_posix().encode("utf-8"))
        digest.update(path.read_bytes().replace(b"\r\n", b"\n"))
    return digest.hexdigest()[:DIGEST_LENGTH]


def _excerpt(folder: Path, evidence: Evidence) -> dict[str, Any]:
    lines = (folder / evidence.path).read_text(encoding="utf-8", errors="replace").splitlines()
    start = max(1, evidence.line_start - EXCERPT_CONTEXT)
    end = min(len(lines), evidence.line_end + EXCERPT_CONTEXT)
    return {"path": evidence.path, "start": start, "lines": lines[start - 1 : end]}


def _answer_dict(answer: qa.Answer) -> dict[str, Any]:
    return {
        "question": answer.question,
        "statements": [
            {"section": s.section.value, "text": s.text, "evidence_ids": list(s.evidence_ids)}
            for s in answer.statements
        ],
    }


def repository_payload(folder: Path, name: str, questions: Sequence[str]) -> dict[str, Any]:
    commit = content_digest(folder)
    evidence = extract_evidence(folder, name, commit)
    return {
        "commit_kind": "content digest of the fixture folder",
        "brief": brief_to_dict(build_brief(name, commit, evidence)),
        "excerpts": {e.id: _excerpt(folder, e) for e in evidence},
        "reference_answers": [_answer_dict(qa.answer_question(q, evidence)) for q in questions],
    }


def retrieval_config() -> dict[str, Any]:
    return {
        "stopwords": sorted(qa.STOPWORDS),
        "intents": {kind.value: sorted(words) for kind, words in qa.INTENTS.items()},
        "intent_weight": qa.INTENT_WEIGHT,
        "substring_min": qa.SUBSTRING_MIN,
        "plural_min": qa.PLURAL_MIN,
        "keep_ratio": qa.KEEP_RATIO,
        "min_score": qa.MIN_SCORE,
        "limit": qa.LIMIT,
    }


def qa_report(
    root: Path, qa_gold: Mapping[str, Any], brief_gold: Mapping[str, Mapping[str, Any]]
) -> dict[str, Any]:
    repositories: dict[str, Any] = {}
    for name, raw in qa_gold.items():
        folder = root / name
        evidence = extract_evidence(folder, name, content_digest(folder))
        cases = load_qa_cases(raw)
        entry: dict[str, Any] = {
            "commit": content_digest(folder),
            "qa": asdict(evaluate_qa(cases, evidence)),
            "qa_lexical_only": asdict(evaluate_qa(cases, evidence, use_intents=False)),
        }
        if name in brief_gold:
            brief = build_brief(name, entry["commit"], evidence)
            scores = evaluate_brief(brief, brief_gold[name])
            entry["brief"] = {k: asdict(v) for k, v in scores.items()}
        repositories[name] = entry
    return {"label": QA_LABEL, "brief_label": MEASURED_LABEL, "repositories": repositories}


def write_web_data(
    root: Path, out: Path, qa_gold: Mapping[str, Any], report: Mapping[str, Any]
) -> list[Path]:
    out.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    index: list[dict[str, Any]] = []
    for name, raw in qa_gold.items():
        questions = [str(c["question"]) for c in raw]
        payload = repository_payload(root / name, name, questions)
        target = out / f"{name}.json"
        target.write_text(json.dumps(payload, indent=1) + "\n", encoding="utf-8")
        written.append(target)
        index.append(
            {
                "name": name,
                "commit": payload["brief"]["commit"],
                "evidence": len(payload["brief"]["evidence"]),
                "questions": questions,
            }
        )
    manifest = {"repositories": index, "retrieval": retrieval_config(), "evaluation": report}
    target = out / "index.json"
    target.write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    return [*written, target]
