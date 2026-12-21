import json
from pathlib import Path

import pytest

from benchmark.metrics import Case, Choice, assess, filter_choice, summarize, validate

LINES = ["# Rules", "- Use tea", "- Buy coffee"]
GOLD = Case("What drink should I use?", 2, 2, "tea")
UNKNOWN = Case("What price?", None, None, "")
RIGHT = Choice("CONTRIBUTING.md", 2, 2, "Use tea")


@pytest.mark.parametrize(("start", "end"), [(0, 1), (3, 2), (2, 4), (2, None), (None, 2)])
def test_annotation_bounds(start: int | None, end: int | None) -> None:
    with pytest.raises(ValueError, match="interval"):
        validate(Case("why", start, end, "tea"), LINES)


def test_annotation_requires_evidence() -> None:
    with pytest.raises(ValueError, match="support"):
        validate(Case("why", 2, 2, "water"), LINES)
    with pytest.raises(ValueError, match="support"):
        validate(Case("why", 2, 2, ""), LINES)


def test_existing_line_does_not_prove_claim() -> None:
    wrong = Choice("CONTRIBUTING.md", 2, 2, "Buy coffee")
    assert assess(GOLD, wrong, LINES) == "unsupported"
    assert assess(GOLD, Choice("CONTRIBUTING.md", 3, 3, "Buy coffee"), LINES) == "unsupported"
    assert assess(UNKNOWN, RIGHT, LINES) == "unsupported"
    assert assess(GOLD, Choice("README", 2, 2, "tea"), LINES) == "invalid_path"
    assert assess(GOLD, Choice("CONTRIBUTING.md", 0, 0, "tea"), LINES) == "invalid_line"


def test_paired_gate_and_refusals() -> None:
    assert filter_choice(RIGHT, LINES, False) is None
    assert filter_choice(RIGHT, LINES, True) == RIGHT
    assert filter_choice(Choice("README", 2, 2, "tea"), LINES, True) is None
    assert assess(GOLD, None, LINES) == "miss"
    assert assess(UNKNOWN, None, LINES) == "refusal"
    assert assess(GOLD, RIGHT, LINES) == "hit"
    assert summarize(["hit", "miss", "unsupported", "refusal"], 2) == {
        "recall": 0.5,
        "coverage": 0.5,
        "abstention": 0.5,
        "accuracy": 0.5,
        "invalid_path": 0,
        "invalid_line": 0,
        "unsupported": 0.5,
    }
    assert summarize(["miss", "refusal"], 1)["unsupported"] is None


def test_frozen_proof_matches_manifest_and_totals() -> None:
    root = Path(__file__).resolve().parents[1]
    cases = json.loads((root / "benchmark/cases.json").read_text(encoding="utf8"))
    proof = json.loads((root / "docs/results/heldout.json").read_text(encoding="utf8"))
    repos = proof["repositories"]
    assert len(cases) == len(repos) >= 20
    assert {row["repo"] for row in cases} == set(repos)
    for method, report in proof["summary"].items():
        outcomes: list[str] = []
        for row in cases:
            positive, negative = row["cases"]
            assert positive[1] == positive[2]
            assert positive[3]
            assert negative[1:] == [None, None, ""]
            pair = repos[row["repo"]]["responses"][method]
            assert len(pair) == 2
            assert (pair[0][1] == "hit") == (pair[0][0] == positive[1])
            assert (pair[1][1] == "refusal") == (pair[1][0] is None)
            outcomes.extend(result for _, result in pair)
        assert sum(report["counts"].values()) == len(outcomes)
        for key, value in report["counts"].items():
            assert outcomes.count(key) == value
        for metric in ("accuracy", "coverage", "abstention", "recall"):
            assert report["macro"][metric] == [summarize(outcomes, len(cases))[metric], len(cases)]


@pytest.mark.parametrize(("start", "end"), [(True, 1), (1, True), (1.0, 1), (1, 1.0)])
def test_strict_line_numbers(start: int, end: int) -> None:
    with pytest.raises(ValueError, match="interval"):
        validate(Case("why", start, end, "Rules"), LINES)
    choice = Choice(RIGHT.path, start, end, "Rules")
    assert assess(GOLD, choice, LINES) == "invalid_line"
    assert filter_choice(choice, LINES, True) is None
    assert assess(GOLD, Choice("README", start, end, "Rules"), LINES) == "invalid_path"
