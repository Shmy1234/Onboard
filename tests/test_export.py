import hashlib
from pathlib import Path

from onboard import qa
from onboard.domain import EvidenceKind
from onboard.evaluation import MEASURED_LABEL
from onboard.export import (
    DIGEST_LENGTH,
    content_digest,
    qa_report,
    repository_payload,
    retrieval_config,
)


def test_content_digest_normalizes_crlf_and_lf_equally(tmp_path: Path) -> None:
    lf_dir = tmp_path / "lf"
    crlf_dir = tmp_path / "crlf"
    (lf_dir / "src").mkdir(parents=True)
    (crlf_dir / "src").mkdir(parents=True)
    (lf_dir / "README.md").write_bytes(b"# Title\n\nline two\n")
    (crlf_dir / "README.md").write_bytes(b"# Title\r\n\r\nline two\r\n")
    (lf_dir / "src" / "app.py").write_bytes(b"x = 1\ny = 2\n")
    (crlf_dir / "src" / "app.py").write_bytes(b"x = 1\r\ny = 2\r\n")

    digest_lf = content_digest(lf_dir)
    digest_crlf = content_digest(crlf_dir)
    assert digest_lf == digest_crlf
    assert len(digest_lf) == DIGEST_LENGTH
    assert all(ch in "0123456789abcdef" for ch in digest_lf)


def test_content_digest_uses_posix_sorted_relative_paths(tmp_path: Path) -> None:
    (tmp_path / "a-b").mkdir()
    (tmp_path / "a" / "b").mkdir(parents=True)
    (tmp_path / "a-b" / "z.txt").write_bytes(b"dash\n")
    (tmp_path / "a" / "b" / "a.txt").write_bytes(b"slash\n")

    expected = hashlib.sha256()
    for posix_path, body in (("a-b/z.txt", b"dash\n"), ("a/b/a.txt", b"slash\n")):
        expected.update(posix_path.encode("utf-8"))
        expected.update(body)
    assert content_digest(tmp_path) == expected.hexdigest()[:DIGEST_LENGTH]


def test_content_digest_changes_when_path_or_content_changes(tmp_path: Path) -> None:
    first = tmp_path / "first"
    renamed = tmp_path / "renamed"
    edited = tmp_path / "edited"
    for folder in (first, renamed, edited):
        folder.mkdir()
    (first / "a.txt").write_text("hello\n", encoding="utf-8")
    (renamed / "b.txt").write_text("hello\n", encoding="utf-8")
    (edited / "a.txt").write_text("world\n", encoding="utf-8")

    digests = {content_digest(first), content_digest(renamed), content_digest(edited)}
    assert len(digests) == 3


def test_repository_payload_clamps_excerpt_bounds_at_file_edges(tmp_path: Path) -> None:
    (tmp_path / "README.md").write_text("## Setup\n```sh\npytest\n```\n", encoding="utf-8")
    payload = repository_payload(tmp_path, "mini", ["How do I run tests?"])
    evidence = payload["brief"]["evidence"]
    assert len(evidence) == 1
    excerpt = payload["excerpts"][evidence[0]["id"]]
    assert excerpt["path"] == "README.md"
    assert excerpt["start"] == 1
    assert excerpt["lines"] == ["## Setup", "```sh", "pytest", "```"]
    assert payload["commit_kind"] == "content digest of the fixture folder"
    assert len(payload["reference_answers"]) == 1


def test_retrieval_config_and_qa_report_match_constants(tmp_path: Path) -> None:
    config = retrieval_config()
    assert config["stopwords"] == sorted(qa.STOPWORDS)
    assert set(config["intents"]) == {kind.value for kind in EvidenceKind}
    assert config["min_score"] == qa.MIN_SCORE
    assert config["limit"] == qa.LIMIT

    repo = tmp_path / "tiny"
    repo.mkdir()
    (repo / "README.md").write_text("## Install\n```\npip install .\n```\n", encoding="utf-8")
    qa_gold = {"tiny": [{"question": "How do I install?", "expected": ["README.md:3"]}]}
    report = qa_report(tmp_path, qa_gold, {})
    assert report["brief_label"] == MEASURED_LABEL
    assert "brief" not in report["repositories"]["tiny"]
    assert report["repositories"]["tiny"]["qa"]["recall"] == 1.0
