import io
import json
from pathlib import Path

import pytest

from onboard.cli import MISSING_FOLDER, main


def run(argv: list[str]) -> tuple[int, dict[str, object]]:
    out = io.StringIO()
    code = main(argv, resolve_commit=lambda _folder: "deadbeef", stdout=out)
    return code, json.loads(out.getvalue())


def test_brief_prints_json_with_resolved_commit(sample_repo: Path) -> None:
    code, data = run(["brief", str(sample_repo), "--repository", "sample"])
    assert code == 0
    assert data["commit"] == "deadbeef"
    assert data["repository"] == "sample"


def test_brief_writes_file_and_database(sample_repo: Path, tmp_path: Path) -> None:
    target = tmp_path / "brief.json"
    database = tmp_path / "evidence.db"
    code, _ = run(["brief", str(sample_repo), "--out", str(target), "--db", str(database)])
    assert code == 0
    assert json.loads(target.read_text(encoding="utf-8"))["commit"] == "deadbeef"
    assert database.exists()


def test_evaluate_prints_labelled_scores(sample_repo: Path, gold_path: Path) -> None:
    code, data = run(["evaluate", str(sample_repo), "--gold", str(gold_path)])
    assert code == 0
    assert data["label"] == "measured on fixture"
    assert data["setup"] == {"precision": 1.0, "recall": 1.0}
    assert data["rules"] == {"precision": 1.0, "recall": 1.0}


def test_missing_folder_returns_error_code(tmp_path: Path) -> None:
    out = io.StringIO()
    code = main(["brief", str(tmp_path / "nope")], resolve_commit=lambda _f: "c", stdout=out)
    assert code == MISSING_FOLDER


def test_explicit_commit_skips_resolver_and_defaults_repository_name(sample_repo: Path) -> None:
    called = False

    def fail_resolver(_folder: Path) -> str:
        nonlocal called
        called = True
        raise AssertionError("resolver should not be called")

    out = io.StringIO()
    code = main(["brief", str(sample_repo), "--commit", "explicit99"], fail_resolver, out)
    data = json.loads(out.getvalue())
    assert code == 0
    assert not called
    assert data["commit"] == "explicit99"
    assert data["repository"] == sample_repo.name


def test_missing_folder_fails_for_ask_and_evaluate(tmp_path: Path, gold_path: Path) -> None:
    missing = str(tmp_path / "absent")
    assert main(["ask", missing, "How do I run tests?"], lambda _f: "c", io.StringIO()) == 2
    assert main(["evaluate", missing, "--gold", str(gold_path)], lambda _f: "c", io.StringIO()) == 2


@pytest.mark.parametrize(
    "argv",
    [
        [],
        ["unknown"],
        ["evaluate", "."],
        ["export-web", "--fixtures", ".", "--gold", "gold.json"],
    ],
)
def test_invalid_cli_flags_exit_with_usage_error(argv: list[str]) -> None:
    with pytest.raises(SystemExit) as exc_info:
        main(argv, stdout=io.StringIO())
    assert exc_info.value.code == 2
