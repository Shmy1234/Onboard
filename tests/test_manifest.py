from typing import Any

import pytest

from benchmark.preflight import prepare

POSITIVE = ["Which drink?", 1, 1, "tea"]
NEGATIVE = ["What price?", None, None, ""]


def row(repo: str) -> dict[str, Any]:
    return {
        "repo": repo,
        "commit": "a" * 40,
        "source": ["CONTRIBUTING.md", "b" * 64],
        "terms": ["LICENSE", "c" * 64],
        "cases": [NEGATIVE, POSITIVE],
    }


def read(digest: str) -> bytes:
    return b"- Use tea\n- Buy coffee" if digest == "b" * 64 else b"MIT"


def test_order_and_source_are_preserved() -> None:
    project = prepare([row("a/b")], read)["a/b"]
    assert [case.start for case in project.cases] == [None, 1]
    assert project.lines == ["- Use tea", "- Buy coffee"]
    assert len(project.evidence) == 2


@pytest.mark.parametrize(
    ("key", "value", "error"),
    [
        ("repo", "a/b", "Duplicate"),
        ("repo", "", "repository"),
        ("cases", [POSITIVE, POSITIVE], "pair"),
        ("cases", [NEGATIVE, NEGATIVE], "pair"),
        ("cases", [POSITIVE], "pair"),
        ("cases", [POSITIVE, NEGATIVE, POSITIVE], "pair"),
        ("cases", [POSITIVE, ["why", None, None, None]], "support"),
        ("cases", [NEGATIVE, ["why", 1, 1, "coffee"]], "support"),
        ("cases", [NEGATIVE, ["why", True, 1, "tea"]], "interval"),
        ("cases", [NEGATIVE, ["why", 1]], "case"),
        ("cases", [NEGATIVE, [" ", 1, 1, "tea"]], "question"),
        ("source", ["README", "b" * 64], "source"),
        ("terms", [], "terms"),
    ],
)
def test_reject_bad_final_row(key: str, value: Any, error: str) -> None:
    last = row("c/d")
    last[key] = value
    with pytest.raises(ValueError, match=error):
        prepare([row("a/b"), last], read)


def test_empty_manifest() -> None:
    with pytest.raises(ValueError, match="manifest"):
        prepare([], read)
