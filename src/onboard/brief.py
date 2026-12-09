from collections.abc import Sequence
from typing import Any

from onboard.domain import Brief, Evidence, EvidenceKind, Section, Statement

SECTION_OF = {
    EvidenceKind.SETUP_COMMAND: Section.SETUP,
    EvidenceKind.CONTRIBUTION_RULE: Section.RULES,
    EvidenceKind.DIRECTORY: Section.ARCHITECTURE,
    EvidenceKind.TODO_MARKER: Section.FIRST_AREAS,
}


class UncitedStatementError(ValueError):
    pass


def assemble_brief(
    repository: str,
    commit: str,
    statements: Sequence[Statement],
    evidence: Sequence[Evidence],
) -> Brief:
    known = {e.id for e in evidence}
    for statement in statements:
        if not statement.evidence_ids or not set(statement.evidence_ids) <= known:
            raise UncitedStatementError(statement.text)
    return Brief(repository, commit, tuple(statements), tuple(evidence))


def build_brief(repository: str, commit: str, evidence: Sequence[Evidence]) -> Brief:
    statements = [Statement(SECTION_OF[e.kind], _statement_text(e), (e.id,)) for e in evidence]
    return assemble_brief(repository, commit, statements, evidence)


def _statement_text(evidence: Evidence) -> str:
    match evidence.kind:
        case EvidenceKind.DIRECTORY:
            return f"{evidence.text}/ (for example {evidence.path})"
        case EvidenceKind.TODO_MARKER:
            return f"{evidence.path}:{evidence.line_start} {evidence.text}"
        case _:
            return evidence.text


def brief_to_dict(brief: Brief) -> dict[str, Any]:
    return {
        "repository": brief.repository,
        "commit": brief.commit,
        "statements": [
            {"section": s.section.value, "text": s.text, "evidence_ids": list(s.evidence_ids)}
            for s in brief.statements
        ],
        "evidence": [
            {
                "id": e.id,
                "repository": e.repository,
                "commit": e.commit,
                "path": e.path,
                "line_start": e.line_start,
                "line_end": e.line_end,
                "kind": e.kind.value,
                "text": e.text,
                "authority": e.authority.value,
                "confidence": e.confidence,
            }
            for e in brief.evidence
        ],
    }
