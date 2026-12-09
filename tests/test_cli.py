import io
import json
from pathlib import Path

from onboard.cli import main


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
    assert code == 2
