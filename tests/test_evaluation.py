import json
from pathlib import Path

from hypothesis import given
from hypothesis import strategies as st

from onboard.brief import build_brief
from onboard.evaluation import QaCase, Score, evaluate_brief, evaluate_qa, load_qa_cases, score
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


def test_qa_evaluation_scores_citations_and_abstentions(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    cases = [
        QaCase("How do I install this project?", ("README.md:8", "README.md:9")),
        QaCase("What are the contribution rules?", ("CONTRIBUTING.md:5",)),
        QaCase("Who maintains this project?", ()),
    ]
    result = evaluate_qa(cases, evidence)
    assert result.answerable == 2
    assert result.unanswerable == 1
    assert result.recall == 0.75
    assert result.precision == 0.625
    assert result.abstention_accuracy == 1.0


def test_qa_cases_load_from_gold_file() -> None:
    gold = Path(__file__).parent / "fixtures" / "qa_gold.json"
    cases = load_qa_cases(json.loads(gold.read_text(encoding="utf-8"))["sample_repo"])
    assert cases[0].question == "How do I install this project?"
    assert cases[0].expected == ("README.md:8", "README.md:9")


def test_evaluate_qa_handles_only_unanswerable_or_only_answerable_cases(
    sample_repo: Path,
) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    only_unanswerable = evaluate_qa([QaCase("Who owns this?", ())], evidence)
    assert only_unanswerable.answerable == 0
    assert only_unanswerable.unanswerable == 1
    assert only_unanswerable.precision == 0.0
    assert only_unanswerable.recall == 0.0
    assert only_unanswerable.abstention_accuracy == 1.0

    only_answerable = evaluate_qa(
        [QaCase("How do I install this project?", ("README.md:9",))], evidence
    )
    assert only_answerable.answerable == 1
    assert only_answerable.unanswerable == 0
    assert only_answerable.abstention_accuracy == 1.0
