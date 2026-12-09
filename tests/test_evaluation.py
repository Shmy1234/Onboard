import json
from pathlib import Path

from hypothesis import given
from hypothesis import strategies as st

from onboard.brief import build_brief
from onboard.evaluation import Score, evaluate_brief, score
from onboard.extract import extract_evidence


def test_perfect_match_scores_one() -> None:
    assert score(["a", "b"], ["a", "b"]) == Score(precision=1.0, recall=1.0)


def test_extra_and_missing_items_lower_precision_and_recall() -> None:
    assert score(["a", "x"], ["a", "b", "c", "d"]) == Score(precision=0.5, recall=0.25)


def test_empty_prediction_scores_zero_against_gold() -> None:
    assert score([], ["a"]) == Score(precision=0.0, recall=0.0)


@given(st.lists(st.text(max_size=5), max_size=8), st.lists(st.text(max_size=5), max_size=8))
def test_scores_stay_between_zero_and_one(predicted: list[str], gold: list[str]) -> None:
    result = score(predicted, gold)
    assert 0.0 <= result.precision <= 1.0
    assert 0.0 <= result.recall <= 1.0


def test_fixture_brief_matches_gold_exactly(sample_repo: Path, gold_path: Path) -> None:
    gold = json.loads(gold_path.read_text(encoding="utf-8"))
    brief = build_brief("sample", "c1", extract_evidence(sample_repo, "sample", "c1"))
    result = evaluate_brief(brief, gold)
    assert result["setup"] == Score(precision=1.0, recall=1.0)
    assert result["rules"] == Score(precision=1.0, recall=1.0)
