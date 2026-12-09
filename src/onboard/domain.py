import hashlib
from dataclasses import dataclass
from enum import Enum


class EvidenceKind(Enum):
    SETUP_COMMAND = "setup_command"
    CONTRIBUTION_RULE = "contribution_rule"
    DIRECTORY = "directory"
    TODO_MARKER = "todo_marker"


class Authority(Enum):
    DOCUMENTATION = "documentation"
    SOURCE_TREE = "source_tree"


class Section(Enum):
    SETUP = "setup"
    RULES = "rules"
    ARCHITECTURE = "architecture"
    FIRST_AREAS = "first_areas"


@dataclass(frozen=True, slots=True)
class Evidence:
    repository: str
    commit: str
    path: str
    line_start: int
    line_end: int
    kind: EvidenceKind
    text: str
    authority: Authority
    confidence: float

    @property
    def id(self) -> str:
        fields = (
            self.repository,
            self.commit,
            self.path,
            str(self.line_start),
            str(self.line_end),
            self.kind.value,
            self.text,
        )
        return hashlib.sha256("\x1f".join(fields).encode("utf-8")).hexdigest()[:16]


@dataclass(frozen=True, slots=True)
class Statement:
    section: Section
    text: str
    evidence_ids: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class Brief:
    repository: str
    commit: str
    statements: tuple[Statement, ...]
    evidence: tuple[Evidence, ...]
