from pathlib import Path

from onboard.cli import main

ROOT = Path(__file__).parents[1]
FIXTURES = ROOT / "tests" / "fixtures"
COMMITTED = ROOT / "web" / "public" / "data"


def test_committed_web_data_matches_a_fresh_export(tmp_path: Path) -> None:
    argv = ["export-web", "--fixtures", str(FIXTURES), "--gold", str(FIXTURES / "qa_gold.json")]
    main([*argv, "--out", str(tmp_path)], stdout=open(tmp_path / "log", "w"))  # noqa: SIM115
    for name in ("index.json", "sample_repo.json", "notes_repo.json"):
        fresh = (tmp_path / name).read_text(encoding="utf-8").replace("\r\n", "\n")
        kept = (COMMITTED / name).read_text(encoding="utf-8").replace("\r\n", "\n")
        assert fresh == kept, f"{name} is stale: run scripts/demo.ps1"
