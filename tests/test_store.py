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
