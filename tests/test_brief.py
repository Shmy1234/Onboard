from dataclasses import replace
from pathlib import Path

import pytest

from onboard.brief import (
    UncitedStatementError,
    assemble_brief,
    brief_to_dict,
    build_brief,
    statement_text,
)
from onboard.domain import Authority, Evidence, EvidenceKind, Section, Statement
from onboard.extract import extract_evidence


def test_every_statement_cites_existing_evidence(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    brief = build_brief("sample", "c1", evidence)
    known = {e.id for e in brief.evidence}
    assert brief.statements
    for statement in brief.statements:
        assert statement.evidence_ids
        assert set(statement.evidence_ids) <= known


def test_brief_has_all_four_sections(sample_repo: Path) -> None:
    brief = build_brief("sample", "c1", extract_evidence(sample_repo, "sample", "c1"))
    assert {s.section for s in brief.statements} == set(Section)


def test_statement_without_evidence_ids_is_rejected(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    with pytest.raises(UncitedStatementError):
        assemble_brief("sample", "c1", (Statement(Section.SETUP, "do it", ()),), evidence)


def test_statement_citing_unknown_evidence_is_rejected(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    with pytest.raises(UncitedStatementError):
        assemble_brief("sample", "c1", (Statement(Section.SETUP, "do it", ("nope",)),), evidence)


def test_json_form_carries_citation_details(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    data = brief_to_dict(build_brief("sample", "c1", evidence))
    first = data["statements"][0]
    cited = [e for e in data["evidence"] if e["id"] == first["evidence_ids"][0]][0]
    assert {"path", "line_start", "line_end", "commit", "repository"} <= set(cited)
    assert data["commit"] == "c1"


def test_replacing_evidence_text_changes_nothing_about_citation_rule(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    changed = (replace(evidence[0], text="other"), *evidence[1:])
    brief = build_brief("sample", "c1", changed)
    assert {i for s in brief.statements for i in s.evidence_ids} <= {e.id for e in changed}


def test_partially_unknown_evidence_ids_are_rejected(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    mixed = Statement(Section.SETUP, "run setup", (evidence[0].id, "missing-id"))
    with pytest.raises(UncitedStatementError):
        assemble_brief("sample", "c1", (mixed,), evidence)


def test_multi_citation_statement_and_empty_brief_serialize_cleanly(sample_repo: Path) -> None:
    evidence = extract_evidence(sample_repo, "sample", "c1")
    multi = Statement(Section.SETUP, "combined setup", (evidence[0].id, evidence[1].id))
    brief = assemble_brief("sample", "c1", (multi,), evidence)
    serialized = brief_to_dict(brief)
    assert serialized["statements"] == [
        {
            "section": "setup",
            "text": "combined setup",
            "evidence_ids": [evidence[0].id, evidence[1].id],
        }
    ]
    empty = build_brief("empty", "c0", ())
    assert brief_to_dict(empty) == {
        "repository": "empty",
        "commit": "c0",
        "statements": [],
        "evidence": [],
    }


def test_statement_text_formats_every_evidence_kind() -> None:
    base = Evidence(
        "repo",
        "c1",
        "src/app.py",
        12,
        12,
        EvidenceKind.DIRECTORY,
        "src",
        Authority.SOURCE_TREE,
        1.0,
    )
    assert statement_text(base) == "src/ (for example src/app.py)"
    assert statement_text(replace(base, kind=EvidenceKind.TODO_MARKER, text="TODO: fix")) == (
        "src/app.py:12 TODO: fix"
    )
    assert statement_text(replace(base, kind=EvidenceKind.SETUP_COMMAND, text="pytest")) == "pytest"
    assert (
        statement_text(replace(base, kind=EvidenceKind.CONTRIBUTION_RULE, text="Run lint"))
        == "Run lint"
    )
