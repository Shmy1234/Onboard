import sqlite3
from pathlib import Path

from onboard.extract import extract_evidence
from onboard.store import SqliteEvidenceStore


def test_round_trip_returns_the_same_evidence(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    store = SqliteEvidenceStore(sqlite3.connect(":memory:"))
    store.save("sample", "c1", evidence)
    assert store.load("sample", "c1") == evidence


def test_evidence_is_keyed_by_repository_and_commit(sample_repo: Path) -> None:
    first = extract_evidence(sample_repo, "sample", "c1")
    second = extract_evidence(sample_repo, "sample", "c2")
    store = SqliteEvidenceStore(sqlite3.connect(":memory:"))
    store.save("sample", "c1", first)
    store.save("sample", "c2", second)
    assert store.load("sample", "c1") == first
    assert store.load("sample", "c2") == second
    assert store.load("sample", "c3") == ()


def test_saving_again_replaces_the_previous_set(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    store = SqliteEvidenceStore(sqlite3.connect(":memory:"))
    store.save("sample", "c1", evidence)
    store.save("sample", "c1", evidence[:1])
    assert store.load("sample", "c1") == evidence[:1]


def test_same_commit_in_different_repositories_stays_isolated(sample_repo: Path) -> None:
    first = extract_evidence(sample_repo, "repo-a", "shared")
    second = extract_evidence(sample_repo, "repo-b", "shared")[:2]
    store = SqliteEvidenceStore(sqlite3.connect(":memory:"))
    store.save("repo-a", "shared", first)
    store.save("repo-b", "shared", second)
    assert store.load("repo-a", "shared") == first
    assert store.load("repo-b", "shared") == second


def test_saving_empty_sequence_clears_existing_rows_and_preserves_order(
    sample_repo: Path, tmp_path: Path
) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    reversed_items = tuple(reversed(evidence))
    db_path = tmp_path / "store.db"

    conn1 = sqlite3.connect(db_path)
    try:
        store1 = SqliteEvidenceStore(conn1)
        store1.save("sample", "c1", reversed_items)
    finally:
        conn1.close()

    conn2 = sqlite3.connect(db_path)
    try:
        store2 = SqliteEvidenceStore(conn2)
        assert store2.load("sample", "c1") == reversed_items
        store2.save("sample", "c1", ())
        assert store2.load("sample", "c1") == ()
    finally:
        conn2.close()
