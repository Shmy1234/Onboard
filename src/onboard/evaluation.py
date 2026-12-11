from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from statistics import fmean
from typing import Any

from onboard.domain import Brief, Evidence, Section
from onboard.qa import answer_question

MEASURED_LABEL = "measured on fixture"


@dataclass(frozen=True, slots=True)
class Score:
    precision: float
    recall: float


@dataclass(frozen=True, slots=True)
class QaCase:
    question: str
    expected: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class QaScore:
    answerable: int
    unanswerable: int
    precision: float
    recall: float
    abstention_accuracy: float


def score(predicted: Sequence[str], gold: Sequence[str]) -> Score:
    hits = len(set(predicted) & set(gold))
    precision = hits / len(set(predicted)) if predicted else 0.0
    recall = hits / len(set(gold)) if gold else 1.0
    return Score(precision, recall)


def evaluate_brief(brief: Brief, gold: Mapping[str, Sequence[str]]) -> dict[str, Score]:
    def texts(section: Section) -> list[str]:
        return [s.text for s in brief.statements if s.section is section]

    return {
        "setup": score(texts(Section.SETUP), gold["setup"]),
        "rules": score(texts(Section.RULES), gold["rules"]),
    }


def load_qa_cases(raw: Sequence[Mapping[str, Any]]) -> tuple[QaCase, ...]:
    return tuple(QaCase(str(c["question"]), tuple(c["expected"])) for c in raw)


def cited_locations(
    question: str, evidence: Sequence[Evidence], use_intents: bool = True
) -> list[str]:
    by_id = {e.id: e for e in evidence}
    answer = answer_question(question, evidence, use_intents)
    return [
        f"{by_id[i].path}:{by_id[i].line_start}" for s in answer.statements for i in s.evidence_ids
    ]


def evaluate_qa(
    cases: Sequence[QaCase], evidence: Sequence[Evidence], use_intents: bool = True
) -> QaScore:
    answerable = [c for c in cases if c.expected]
    unanswerable = [c for c in cases if not c.expected]
    scores = [
        score(cited_locations(c.question, evidence, use_intents), c.expected) for c in answerable
    ]
    abstained = [not cited_locations(c.question, evidence, use_intents) for c in unanswerable]
    return QaScore(
        answerable=len(answerable),
        unanswerable=len(unanswerable),
        precision=fmean(s.precision for s in scores) if scores else 0.0,
        recall=fmean(s.recall for s in scores) if scores else 0.0,
        abstention_accuracy=fmean(1.0 if a else 0.0 for a in abstained) if abstained else 1.0,
    )
