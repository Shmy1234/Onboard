import sqlite3
from collections.abc import Sequence

from onboard.domain import Authority, Evidence, EvidenceKind

SCHEMA = """
CREATE TABLE IF NOT EXISTS evidence (
    repository TEXT NOT NULL,
    commit_id TEXT NOT NULL,
    ordinal INTEGER NOT NULL,
    path TEXT NOT NULL,
    line_start INTEGER NOT NULL,
    line_end INTEGER NOT NULL,
    kind TEXT NOT NULL,
    text TEXT NOT NULL,
    authority TEXT NOT NULL,
    confidence REAL NOT NULL,
    PRIMARY KEY (repository, commit_id, ordinal)
)
"""


class SqliteEvidenceStore:
    def __init__(self, connection: sqlite3.Connection) -> None:
        self._connection = connection
        self._connection.execute(SCHEMA)

    def save(self, repository: str, commit: str, evidence: Sequence[Evidence]) -> None:
        with self._connection:
            self._connection.execute(
                "DELETE FROM evidence WHERE repository = ? AND commit_id = ?",
                (repository, commit),
            )
            self._connection.executemany(
                "INSERT INTO evidence VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [
                    (
                        repository,
                        commit,
                        ordinal,
                        e.path,
                        e.line_start,
                        e.line_end,
                        e.kind.value,
                        e.text,
                        e.authority.value,
                        e.confidence,
                    )
                    for ordinal, e in enumerate(evidence)
                ],
            )

    def load(self, repository: str, commit: str) -> tuple[Evidence, ...]:
        rows = self._connection.execute(
            "SELECT path, line_start, line_end, kind, text, authority, confidence "
            "FROM evidence WHERE repository = ? AND commit_id = ? ORDER BY ordinal",
            (repository, commit),
        ).fetchall()
        return tuple(
            Evidence(
                repository,
                commit,
                path,
                start,
                end,
                EvidenceKind(kind),
                text,
                Authority(authority),
                confidence,
            )
            for path, start, end, kind, text, authority, confidence in rows
        )
