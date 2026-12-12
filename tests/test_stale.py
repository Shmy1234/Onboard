import io
import json
import subprocess
from pathlib import Path

import pytest

from onboard.cli import STALE_EVIDENCE, main


def git(repo: Path, *args: str) -> str:
    result = subprocess.run(
        ["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@t", *args],
        capture_output=True,
        text=True,
        check=True,
    )
    return result.stdout.strip()


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    root = tmp_path / "repo"
    root.mkdir()
    (root / "README.md").write_text("## Install\n\n```sh\npip install x\n```\n", encoding="utf-8")
    git(root, "init", "-q")
    git(root, "add", "-A")
    git(root, "commit", "-qm", "init")
    return root


def call(argv: list[str]) -> tuple[int, dict[str, object]]:
    out = io.StringIO()
    code = main(argv, stdout=out)
    return code, json.loads(out.getvalue())


def test_clean_repository_answers_at_head(repo: Path) -> None:
    code, data = call(["ask", str(repo), "How do I install?"])
    assert code == 0
    assert data["commit"] == git(repo, "rev-parse", "HEAD")
    assert data["abstained"] is False


@pytest.mark.parametrize("command", ["ask", "brief"])
def test_modified_file_is_rejected(repo: Path, command: str) -> None:
    (repo / "README.md").write_text("## Install\n\n```sh\nevil\n```\n", encoding="utf-8")
    argv = [command, str(repo), "How do I install?"] if command == "ask" else [command, str(repo)]
    code, data = call(argv)
    assert code == STALE_EVIDENCE
    assert data["error"] == "stale_evidence"
    assert "README.md" in str(data["detail"])


def test_untracked_file_is_rejected(repo: Path) -> None:
    (repo / "new.py").write_text("TODO: x\n", encoding="utf-8")
    code, _ = call(["brief", str(repo)])
    assert code == STALE_EVIDENCE


def test_explicit_commit_not_matching_head_is_rejected(repo: Path) -> None:
    code, data = call(["ask", str(repo), "install?", "--commit", "0" * 40])
    assert code == STALE_EVIDENCE
    assert data["error"] == "stale_evidence"


def test_cached_evidence_for_old_commit_is_not_reused(repo: Path, tmp_path: Path) -> None:
    db = str(tmp_path / "e.db")
    first = git(repo, "rev-parse", "HEAD")
    assert call(["brief", str(repo), "--db", db])[0] == 0
    (repo / "README.md").write_text("## Install\n\n```sh\nuv sync\n```\n", encoding="utf-8")
    git(repo, "commit", "-qam", "next")
    code, data = call(["ask", str(repo), "How do I install?", "--db", db])
    assert code == 0
    assert data["commit"] != first
    assert "uv sync" in json.dumps(data["statements"])


def test_non_git_folder_without_commit_is_rejected(tmp_path: Path) -> None:
    code, data = call(["brief", str(tmp_path)])
    assert code == STALE_EVIDENCE
    assert data["error"] == "not_a_repository"


def test_missing_git_is_reported(repo: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    def no_git(*_args: object, **_kwargs: object) -> None:
        raise FileNotFoundError("git")

    monkeypatch.setattr("onboard.cli.subprocess.run", no_git)
    code, data = call(["ask", str(repo), "install?"])
    assert code == STALE_EVIDENCE
    assert data["error"] == "git_unavailable"
