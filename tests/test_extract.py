import os
import subprocess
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


def test_skipped_and_hidden_directories_are_excluded(tmp_path: Path) -> None:
    for name in ("node_modules", "__pycache__", "dist", "build", "target", "vendor", ".git"):
        folder = tmp_path / name
        folder.mkdir()
        (folder / "file.py").write_text("TODO: hidden\n", encoding="utf-8")
    (tmp_path / "empty_dir").mkdir()
    src = tmp_path / "src"
    src.mkdir()
    (src / "app.py").write_text("TODO: visible task\n", encoding="utf-8")

    evidence = extract_evidence(tmp_path, "repo", "c1")
    assert texts(evidence, EvidenceKind.DIRECTORY) == ["src"]
    assert texts(evidence, EvidenceKind.TODO_MARKER) == ["TODO: visible task"]
    assert all("\\" not in e.path for e in evidence)


def test_non_text_files_are_skipped_and_invalid_utf8_is_tolerated(tmp_path: Path) -> None:
    (tmp_path / "image.png").write_bytes(b"TODO: binary payload")
    (tmp_path / "notes.txt").write_bytes(b"\xff\xfeTODO: keep reading\n")

    evidence = extract_evidence(tmp_path, "repo", "c1")
    todos = [e for e in evidence if e.kind is EvidenceKind.TODO_MARKER]
    assert len(todos) == 1
    assert todos[0].path == "notes.txt"
    assert "TODO: keep reading" in todos[0].text


def test_setup_heading_matching_and_ordering_across_kinds(tmp_path: Path) -> None:
    (tmp_path / "README.md").write_text(
        "## Getting Started\n\n```sh\nnpm ci\n```\n\n## Usage\n\n```sh\nnpm start\n```\n",
        encoding="utf-8",
    )
    (tmp_path / "CONTRIBUTING.md").write_text("- Keep commits small\n", encoding="utf-8")
    pkg = tmp_path / "pkg"
    pkg.mkdir()
    (pkg / "mod.py").write_text("value = 1\nTODO: add tests\n", encoding="utf-8")

    evidence = extract_evidence(tmp_path, "repo", "c1")
    assert [e.kind for e in evidence] == [
        EvidenceKind.SETUP_COMMAND,
        EvidenceKind.CONTRIBUTION_RULE,
        EvidenceKind.DIRECTORY,
        EvidenceKind.TODO_MARKER,
    ]
    assert texts(evidence, EvidenceKind.SETUP_COMMAND) == ["npm ci"]
    assert evidence[2].path == "pkg/mod.py"
    assert evidence[3].line_start == 2


def test_external_symlinks_are_not_evidence(tmp_path: Path) -> None:
    outside = tmp_path / "outside"
    outside.mkdir()
    secret = outside / "notes.md"
    secret.write_text("## Install\n\n```sh\nleak\n```\n- leak rule\nTODO: leak\n", encoding="utf-8")
    repo = tmp_path / "repo"
    (repo / "pkg").mkdir(parents=True)
    (repo / "pkg" / "mod.py").write_text("TODO: keep\n", encoding="utf-8")
    try:
        (repo / "README.md").symlink_to(secret)
    except OSError as error:
        if os.name != "nt" or getattr(error, "winerror", None) != 1314:
            raise
        subprocess.run(
            ["cmd.exe", "/d", "/c", "mklink", "/J", r"repo\linked", "outside"],
            cwd=tmp_path,
            check=True,
        )
        assert (repo / "linked" / secret.name).samefile(secret)
    else:
        (repo / "CONTRIBUTING.md").symlink_to(secret)
        (repo / "pkg" / "linked.md").symlink_to(secret)
        (repo / "only").mkdir()
        (repo / "only" / "x.md").symlink_to(secret)

    evidence = extract_evidence(repo, "repo", "c1")
    assert all("leak" not in e.text for e in evidence)
    assert [e.path for e in evidence] == ["pkg/mod.py", "pkg/mod.py"]
