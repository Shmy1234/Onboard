from dataclasses import replace

from onboard.domain import Authority, Evidence, EvidenceKind

BASE = Evidence(
    repository="r",
    commit="c1",
    path="README.md",
    line_start=3,
    line_end=3,
    kind=EvidenceKind.SETUP_COMMAND,
    text="pytest",
    authority=Authority.DOCUMENTATION,
    confidence=1.0,
)


def test_id_is_stable_for_equal_fields() -> None:
    assert BASE.id == replace(BASE).id


def test_id_changes_with_commit_path_lines_and_text() -> None:
    variants = [
        replace(BASE, commit="c2"),
        replace(BASE, path="CONTRIBUTING.md"),
        replace(BASE, line_start=4, line_end=4),
        replace(BASE, text="pytest -q"),
    ]
    ids = {BASE.id, *(v.id for v in variants)}
    assert len(ids) == 5
