import json
from statistics import fmean
from typing import Any

import numpy as np

from benchmark.inputs import manifest, read
from benchmark.metrics import GUIDE, Case, Choice, assess, filter_choice, summarize, validate
from benchmark.networks import Embeddings, Reader
from onboard.domain import Authority, Evidence, EvidenceKind
from onboard.markdown import BlockKind, parse_markdown
from onboard.qa import answer_question, score, tokens


def candidates(row: dict[str, Any]) -> tuple[list[str], list[Evidence]]:
    read(row["terms"][1])
    path, digest = row["source"]
    if path != GUIDE:
        raise ValueError(path)
    text = read(digest).decode("utf8")
    evidence = [
        Evidence(
            row["repo"],
            row["commit"],
            path,
            b.line,
            b.line,
            EvidenceKind.CONTRIBUTION_RULE,
            b.text,
            Authority.DOCUMENTATION,
            1.0,
        )
        for b in parse_markdown(text)
        if b.kind == BlockKind.ITEM
    ]
    if not evidence:
        raise ValueError("No candidates")
    return text.splitlines(), evidence


def cite(item: Evidence) -> Choice:
    return Choice(item.path, item.line_start, item.line_end, item.text)


def native(question: str, evidence: list[Evidence], intent: bool) -> Choice | None:
    answer = answer_question(question, evidence, intent)
    if answer.abstained:
        return None
    selected = answer.statements[0].evidence_ids[0]
    return cite(next(e for e in evidence if e.id == selected))


class Trial:
    def __init__(self) -> None:
        self.embed = Embeddings()
        self.reader = Reader()

    def predict(
        self, question: str, evidence: list[Evidence], vectors: Any, lines: list[str]
    ) -> dict[str, Choice | None]:
        similarities = vectors @ self.embed.vector(question)
        top = [evidence[i] for i in np.argsort(-similarities, kind="stable")[:3]]
        best, confident = self.reader.choose(question, [e.text for e in top])
        selected = cite(top[best])
        asked = tokens(question)
        return {
            "lexical": native(question, evidence, False),
            "intent_forced": cite(max(evidence, key=lambda e: score(asked, e))),
            "intent": native(question, evidence, True),
            "minilm": cite(top[0]),
            "flan_forced": selected,
            "flan_cited": filter_choice(selected, lines, True),
            "flan_gated": filter_choice(selected, lines, confident),
        }

    def evaluate(self, row: dict[str, Any]) -> dict[str, Any]:
        lines, evidence = candidates(row)
        cases = [Case(*raw) for raw in row["cases"]]
        vectors = np.stack([self.embed.vector(e.text) for e in evidence])
        results: dict[str, list[list[Any]]] = {}
        for case in cases:
            validate(case, lines)
            predictions = self.predict(case.question, evidence, vectors, lines)
            for method, choice in predictions.items():
                outcome = assess(case, choice, lines)
                results.setdefault(method, []).append([choice.start if choice else None, outcome])
        return {"items": len(evidence), "responses": results}


def aggregate(rows: list[dict[str, Any]], method: str) -> dict[str, Any]:
    scores = [[outcome for _, outcome in row["responses"][method]] for row in rows]
    rates = [summarize(pair, 1) for pair in scores]
    flat = [value for pair in scores for value in pair]
    macro = {}
    for key in rates[0]:
        values = [rate[key] for rate in rates if rate[key] is not None]
        macro[key] = [round(fmean(values), 6) if values else None, len(values)]
    return {
        "counts": {
            k: flat.count(k)
            for k in ("hit", "miss", "refusal", "invalid_path", "invalid_line", "unsupported")
        },
        "macro": macro,
    }


def main() -> None:
    trial = Trial()
    repos = {r["repo"]: trial.evaluate(r) for r in manifest("cases.json")}
    methods = next(iter(repos.values()))["responses"]
    summary = {method: aggregate(list(repos.values()), method) for method in methods}
    print(json.dumps({"summary": summary, "repositories": repos}, sort_keys=True))


if __name__ == "__main__":
    main()
