import re
from collections.abc import Sequence
from dataclasses import dataclass

from onboard.brief import SECTION_OF, statement_text
from onboard.domain import Evidence, EvidenceKind, Statement

WORD = re.compile(r"[a-z0-9]+")
STOPWORDS = frozenset(
    [
        "a",
        "an",
        "and",
        "are",
        "as",
        "at",
        "be",
        "before",
        "by",
        "can",
        "do",
        "does",
        "for",
        "from",
        "how",
        "i",
        "if",
        "in",
        "is",
        "it",
        "me",
        "my",
        "need",
        "of",
        "on",
        "or",
        "should",
        "so",
        "that",
        "the",
        "this",
        "to",
        "what",
        "when",
        "which",
        "who",
        "why",
        "will",
        "with",
        "you",
        "your",
    ]
)
INTENTS = {
    EvidenceKind.SETUP_COMMAND: frozenset(
        [
            "install",
            "setup",
            "set",
            "run",
            "start",
            "started",
            "build",
            "test",
            "command",
            "environment",
            "dependency",
            "locally",
            "local",
            "lint",
            "linter",
        ]
    ),
    EvidenceKind.CONTRIBUTION_RULE: frozenset(
        [
            "contribute",
            "contributing",
            "contribution",
            "rule",
            "pull",
            "request",
            "pr",
            "issue",
            "commit",
            "style",
            "format",
            "formatter",
            "guideline",
            "convention",
            "review",
            "sign",
        ]
    ),
    EvidenceKind.DIRECTORY: frozenset(
        [
            "structure",
            "layout",
            "directory",
            "folder",
            "architecture",
            "organised",
            "organized",
            "code",
            "source",
            "where",
            "module",
            "defined",
            "live",
        ]
    ),
    EvidenceKind.TODO_MARKER: frozenset(
        ["todo", "first", "good", "beginner", "task", "help", "unfinished", "missing"]
    ),
}
INTENT_WEIGHT = 2
SUBSTRING_MIN = 4
PLURAL_MIN = 4
KEEP_RATIO = 0.75
MIN_SCORE = 2
LIMIT = 5


@dataclass(frozen=True, slots=True)
class Answer:
    question: str
    statements: tuple[Statement, ...]

    @property
    def abstained(self) -> bool:
        return not self.statements


def _stem(word: str) -> str:
    if len(word) >= PLURAL_MIN and word.endswith("s") and not word.endswith("ss"):
        return word[:-1]
    return word


def tokens(text: str) -> tuple[str, ...]:
    words = (_stem(w) for w in WORD.findall(text.lower()) if w not in STOPWORDS)
    return tuple(dict.fromkeys(words))


def _related(a: str, b: str) -> bool:
    if a == b:
        return True
    return min(len(a), len(b)) >= SUBSTRING_MIN and (a in b or b in a)


def score(question: Sequence[str], evidence: Evidence, use_intents: bool = True) -> int:
    document = tokens(f"{evidence.text} {evidence.path}")
    lexical = sum(1 for q in question if any(_related(q, d) for d in document))
    intent = use_intents and any(q in INTENTS[evidence.kind] for q in question)
    return lexical + (INTENT_WEIGHT if intent else 0)


def answer_question(
    question: str, evidence: Sequence[Evidence], use_intents: bool = True
) -> Answer:
    asked = tokens(question)
    scored = [(score(asked, e, use_intents), index, e) for index, e in enumerate(evidence)]
    best = max((s for s, _, _ in scored), default=0)
    if best < MIN_SCORE:
        return Answer(question, ())
    kept = sorted(
        ((s, i, e) for s, i, e in scored if s >= best * KEEP_RATIO), key=lambda t: (-t[0], t[1])
    )[:LIMIT]
    statements = tuple(
        Statement(SECTION_OF[e.kind], statement_text(e), (e.id,)) for _, _, e in kept
    )
    return Answer(question, statements)
