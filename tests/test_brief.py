from dataclasses import replace
from pathlib import Path

import pytest

from onboard.brief import UncitedStatementError, assemble_brief, brief_to_dict, build_brief
from onboard.domain import Section, Statement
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
