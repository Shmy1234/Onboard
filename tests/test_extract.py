from collections.abc import Iterable
from pathlib import Path

from onboard.domain import Evidence, EvidenceKind
from onboard.extract import extract_evidence


def texts(evidence: Iterable[Evidence], kind: EvidenceKind) -> list[str]:
    return [e.text for e in evidence if e.kind is kind]


def test_setup_commands_come_from_setup_headings_only(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "abc123")
    assert texts(evidence, EvidenceKind.SETUP_COMMAND) == [
        "python -m venv .venv",
        "pip install -e .",
        "pytest -q",
    ]


def test_contribution_rules_come_from_contributing_list_items(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "abc123")
    assert texts(evidence, EvidenceKind.CONTRIBUTION_RULE) == [
        "Open an issue before starting work",
        "Keep each pull request focused on one change",
        "Add a test for every behaviour change",
        "Run the formatter before committing",
    ]


def test_architecture_lists_top_level_directories(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "abc123")
    assert texts(evidence, EvidenceKind.DIRECTORY) == ["docs", "src", "tests"]


def test_todo_markers_become_first_areas_with_their_line(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "abc123")
    todos = [e for e in evidence if e.kind is EvidenceKind.TODO_MARKER]
    assert [(e.path, e.line_start, e.text) for e in todos] == [
        ("docs/guide.md", 5, "TODO: document the divide function")
    ]


def test_evidence_carries_repository_and_commit(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "abc123")
    assert {(e.repository, e.commit) for e in evidence} == {("sample", "abc123")}


def test_same_folder_and_commit_give_identical_evidence(sample_repo: Path) -> None:
    first = extract_evidence(sample_repo, "sample", "abc123")
    second = extract_evidence(sample_repo, "sample", "abc123")
    assert first == second


def test_empty_folder_gives_no_evidence(tmp_path: Path) -> None:
    assert extract_evidence(tmp_path, "empty", "c") == ()
