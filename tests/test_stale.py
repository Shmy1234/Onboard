import io
import json
import sqlite3
import subprocess
from pathlib import Path
from typing import Any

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


def test_ignored_readme_is_absent(repo: Path) -> None:
    git(repo, "rm", "--cached", "README.md")
    (repo / ".gitignore").write_text("README.md\n", encoding="utf-8")
    git(repo, "add", ".gitignore")
    git(repo, "commit", "-qm", "ignore local guide")
    assert not git(repo, "status", "--porcelain")
    code, data = call(["ask", str(repo), "How do I install?"])
    assert code == 0
    assert data["cited_evidence"] == []


def test_hidden_edit_uses_committed_setup(repo: Path, tmp_path: Path) -> None:
    head = git(repo, "rev-parse", "HEAD")
    git(repo, "update-index", "--assume-unchanged", "README.md")
    (repo / "README.md").write_text("## Install\n```\nnpm install\n```\n", encoding="utf-8")
    assert not git(repo, "status", "--porcelain")
    code, data = call(["brief", str(repo), "--commit", head])
    assert code == 0
    rows = data["evidence"]
    assert isinstance(rows, list)
    (source,) = rows
    assert source["path"] == git(repo, "ls-tree", "--name-only", head)
    assert source["line_start"] == source["line_end"] == 4
    assert source["text"] == git(repo, "show", head + ":README.md").split("\n")[3]
    gold = tmp_path / "gold.json"
    gold.write_text('{"setup":["pip install x"],"rules":[]}', encoding="utf-8")
    code, scores = call(["evaluate", str(repo), "--gold", str(gold)])
    assert code == 0
    assert scores["setup"] == {"precision": 1.0, "recall": 1.0}


def test_same_commit_cache_cannot_supply_stale_lines(repo: Path, tmp_path: Path) -> None:
    db = str(tmp_path / "old.db")
    argv = ["ask", str(repo), "How do I install?", "--db", db]
    code, expected = call(argv)
    assert code == 0
    with sqlite3.connect(db) as connection:
        connection.execute("UPDATE evidence SET text='pip install wrong', line_start=80")
    assert call(argv) == (0, expected)
    with sqlite3.connect(db) as connection:
        assert connection.execute("SELECT text FROM evidence").fetchall() == [("pip install x",)]


def test_head_and_files_change_after_resolution(
    repo: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    original = subprocess.run
    first = git(repo, "rev-parse", "HEAD")
    resolved: list[bytes] = []

    def advance(args: list[str], **kwargs: Any) -> subprocess.CompletedProcess[bytes]:
        result = original(args, **kwargs)
        if "rev-parse" in args and any(a.startswith("HEAD") for a in args):
            resolved.append(result.stdout)
            if len(resolved) == 1:
                (repo / "README.md").write_text("TODO: later\n", encoding="utf-8")
                git(repo, "commit", "-qam", "advance")
                (repo / "late.py").write_text("TODO: local\n", encoding="utf-8")
        return result

    monkeypatch.setattr(subprocess, "run", advance)
    code, data = call(["brief", str(repo)])
    assert len(resolved) == 1
    assert code == 0
    assert data["commit"] == first
    rows = data["evidence"]
    assert isinstance(rows, list)
    assert [(r["path"], r["text"]) for r in rows] == [("README.md", "pip install x")]


def test_missing_blob_refuses_even_with_cache_and_recovers(repo: Path, tmp_path: Path) -> None:
    argv = ["ask", str(repo), "How do I install?", "--db", str(tmp_path / "e.db")]
    expected = call(argv)
    assert expected[0] == 0
    oid = git(repo, "rev-parse", "HEAD:README.md")
    obj = repo / ".git" / "objects" / oid[:2] / oid[2:]
    saved = obj.rename(tmp_path / "saved")
    assert call(argv)[0] == STALE_EVIDENCE
    saved.rename(obj)
    assert call(argv) == expected


def test_broken_git_root_never_becomes_explicit_fixture(repo: Path) -> None:
    head = git(repo, "rev-parse", "HEAD")
    (repo / ".git" / "HEAD").write_text("broken\n", encoding="ascii")
    assert call(["brief", str(repo), "--commit", head])[0] == STALE_EVIDENCE


def test_only_regular_blobs_contribute_paths_and_lines(repo: Path) -> None:
    git(repo, "config", "core.symlinks", "false")
    (repo / "pkg").mkdir()
    name = "pkg/a file.py"
    (repo / name).write_bytes(b"first\xe2\x80\xa8part\nTODO: keep\n")
    git(repo, "add", name)
    git(repo, "update-index", "--chmod=+x", name)
    oid = git(repo, "rev-parse", "HEAD:README.md")
    git(repo, "update-index", "--add", "--cacheinfo", f"120000,{oid},link.md")
    head = git(repo, "rev-parse", "HEAD")
    git(repo, "update-index", "--add", "--cacheinfo", f"160000,{head},nested")
    git(repo, "checkout-index", "--force", "link.md", name)
    (repo / "nested").mkdir()
    (repo / "nested" / "private.py").write_text("TODO: private\n", encoding="utf-8")
    git(repo, "commit", "-qm", "mixed modes")
    tree = git(repo, "ls-tree", "-r", "--format=%(objectmode) %(path)", "HEAD")
    assert tree.splitlines() == [
        "100644 README.md",
        "120000 link.md",
        "160000 nested",
        f"100755 {name}",
    ]
    assert git(repo, "status", "--porcelain") == ""
    code, data = call(["brief", str(repo)])
    assert code == 0
    rows = data["evidence"]
    assert isinstance(rows, list)
    assert [(r["path"], r["line_start"], r["text"]) for r in rows] == [
        ("README.md", 4, "pip install x"),
        (name, 1, "pkg"),
        (name, 2, "TODO: keep"),
    ]


def test_failed_status_and_unborn_head_refuse(repo: Path) -> None:
    head = git(repo, "rev-parse", "HEAD")
    (repo / ".git" / "index").write_bytes(b"invalid")
    assert call(["brief", str(repo), "--commit", head])[0] == STALE_EVIDENCE
    git(repo, "read-tree", "HEAD")
    git(repo, "update-ref", "-d", "HEAD")
    git(repo, "read-tree", "--empty")
    (repo / "README.md").unlink()
    assert not git(repo, "status", "--porcelain")
    assert call(["brief", str(repo)])[0] == STALE_EVIDENCE


def test_non_utf8_text_keeps_the_rest_of_the_repository(repo: Path) -> None:
    (repo / "pkg").mkdir()
    (repo / "pkg" / "legacy.py").write_bytes(b"# caf\xe9\n# TODO: r\xe9sum\xe9 parser\n")
    git(repo, "add", "-A")
    git(repo, "commit", "-qm", "legacy encoding")
    code, data = call(["brief", str(repo)])
    assert code == 0
    rows = data["evidence"]
    assert isinstance(rows, list)
    assert [(r["path"], r["line_start"], r["text"]) for r in rows] == [
        ("README.md", 4, "pip install x"),
        ("pkg/legacy.py", 1, "pkg"),
        ("pkg/legacy.py", 2, "# TODO: r\ufffdsum\ufffd parser"),
    ]
