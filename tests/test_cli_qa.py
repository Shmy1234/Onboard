import io
import json
from pathlib import Path

from onboard.cli import main

FIXTURES = Path(__file__).parent / "fixtures"


def run(argv: list[str]) -> tuple[int, dict[str, object]]:
    out = io.StringIO()
    code = main(argv, resolve_commit=lambda _folder: "deadbeef", stdout=out)
    return code, json.loads(out.getvalue())


def test_ask_answers_from_the_evidence_store(sample_repo: Path, tmp_path: Path) -> None:
    database = tmp_path / "evidence.db"
    code, data = run(["ask", str(sample_repo), "How do I run the tests?", "--db", str(database)])
    assert code == 0
    assert database.exists()
    cited_evidence = data["cited_evidence"]
    assert isinstance(cited_evidence, list)
    cited = {e["id"] for e in cited_evidence}
    statements = data["statements"]
    assert isinstance(statements, list)
    assert statements
    assert all(set(s["evidence_ids"]) <= cited for s in statements)


def test_ask_reports_abstention(sample_repo: Path) -> None:
    code, data = run(["ask", str(sample_repo), "Who maintains this project?"])
    assert code == 0
    assert data["abstained"] is True
    assert data["statements"] == []


def test_evaluate_qa_prints_labelled_report(tmp_path: Path) -> None:
    target = tmp_path / "qa.json"
    code, data = run(
        [
            "evaluate-qa",
            "--fixtures",
            str(FIXTURES),
            "--gold",
            str(FIXTURES / "qa_gold.json"),
            "--brief-gold",
            f"sample_repo={FIXTURES / 'gold.json'}",
            "--out",
            str(target),
        ]
    )
    assert code == 0
    assert "measured" in str(data["label"])
    repositories = data["repositories"]
    assert isinstance(repositories, dict)
    assert set(repositories) == {"sample_repo", "notes_repo"}
    assert repositories["sample_repo"]["brief"]["setup"] == {"precision": 1.0, "recall": 1.0}
    assert json.loads(target.read_text(encoding="utf-8")) == data


def test_export_web_writes_index_and_repository_files(tmp_path: Path) -> None:
    out = io.StringIO()
    argv = ["export-web", "--fixtures", str(FIXTURES), "--gold", str(FIXTURES / "qa_gold.json")]
    code = main([*argv, "--out", str(tmp_path)], stdout=out)
    assert code == 0
    index = json.loads((tmp_path / "index.json").read_text(encoding="utf-8"))
    assert [r["name"] for r in index["repositories"]] == ["sample_repo", "notes_repo"]
    repo = json.loads((tmp_path / "sample_repo.json").read_text(encoding="utf-8"))
    evidence_ids = {e["id"] for e in repo["brief"]["evidence"]}
    assert set(repo["excerpts"]) == evidence_ids
    assert len(repo["reference_answers"]) == len(index["repositories"][0]["questions"])
