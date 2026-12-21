import re
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from benchmark.metrics import GUIDE, Case, validate
from onboard.domain import Authority, Evidence, EvidenceKind
from onboard.markdown import BlockKind, parse_markdown


@dataclass(frozen=True)
class Project:
    lines: list[str]
    evidence: list[Evidence]
    cases: list[Case]


def annotation(entry: Any, lines: list[str]) -> Case:
    match entry:
        case [question, start, end, support]:
            case = Case(question, start, end, support)
            validate(case, lines)
            return case
    raise ValueError("Invalid case fields")


def pair(raw: object, lines: list[str]) -> list[Case]:
    match raw:
        case [first, second]:
            cases = [annotation(first, lines), annotation(second, lines)]
            if sum(case.start is None for case in cases) == 1:
                return cases
    raise ValueError("Expected a pair of one supported and one unsupported question")


def reference(row: dict[str, Any], key: str) -> tuple[str, str]:
    match row.get(key):
        case [str(path), str(digest)] if path.strip() and re.fullmatch("[0-9a-f]{64}", digest):
            return path, digest
    raise ValueError(f"Invalid {key} reference")


def project(row: dict[str, Any], read: Callable[[str], bytes]) -> Project:
    if not isinstance(row.get("commit"), str) or not re.fullmatch("[0-9a-f]{40}", row["commit"]):
        raise ValueError("Invalid commit")
    path, digest = reference(row, "source")
    if path != GUIDE:
        raise ValueError("Invalid source path")
    read(reference(row, "terms")[1])
    text = read(digest).decode("utf8")
    lines = text.splitlines()
    cases = pair(row.get("cases"), lines)
    evidence = [
        Evidence(
            row["repo"],
            row["commit"],
            path,
            b.line,
            b.line,
            EvidenceKind.CONTRIBUTION_RULE,
            b.text,
            Authority.DOCUMENTATION,
            1.0,
        )
        for b in parse_markdown(text)
        if b.kind == BlockKind.ITEM
    ]
    if not evidence:
        raise ValueError("No candidates")
    return Project(lines, evidence, cases)


def prepare(rows: object, read: Callable[[str], bytes]) -> dict[str, Project]:
    if not isinstance(rows, list) or not rows:
        raise ValueError("Expected a nonempty manifest")
    projects: dict[str, Project] = {}
    for index, row in enumerate(rows, 1):
        repo = row.get("repo") if isinstance(row, dict) else None
        if not isinstance(repo, str) or not repo.strip():
            raise ValueError(f"Invalid repository at row {index}")
        if repo in projects:
            raise ValueError(f"Duplicate repository: {repo}")
        try:
            projects[repo] = project(row, read)
        except ValueError as error:
            raise ValueError(f"{repo}: {error}") from error
    return projects
