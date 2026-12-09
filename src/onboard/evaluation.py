from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from onboard.domain import Brief, Section

MEASURED_LABEL = "measured on fixture"


@dataclass(frozen=True, slots=True)
class Score:
    precision: float
    recall: float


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
