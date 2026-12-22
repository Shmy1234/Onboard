from collections.abc import Callable, Iterable, Iterator
from pathlib import Path

from onboard.domain import Authority, Evidence, EvidenceKind
from onboard.markdown import BlockKind, parse_markdown

SETUP_HEADINGS = ("install", "setup", "getting started", "development")
SKIPPED_DIRECTORIES = {"node_modules", "__pycache__", "dist", "build", "target", "vendor"}
TEXT_SUFFIXES = {".py", ".md", ".ts", ".tsx", ".js", ".rs", ".go", ".txt"}
TODO_MARKER = "TODO"
Maker = Callable[[str, int, EvidenceKind, str, Authority], Evidence]
KIND_ORDER = {
    EvidenceKind.SETUP_COMMAND: 0,
    EvidenceKind.CONTRIBUTION_RULE: 1,
    EvidenceKind.DIRECTORY: 2,
    EvidenceKind.TODO_MARKER: 3,
}


def extract_evidence(root: Path, repository: str, commit: str) -> tuple[Evidence, ...]:
    def files() -> Iterator[tuple[str, str]]:
        for path in sorted(root.rglob("*")):
            name = path.relative_to(root).as_posix()
            if visible(name) and path.is_file() and path.resolve().is_relative_to(root.resolve()):
                text = (
                    path.read_text(encoding="utf-8", errors="replace")
                    if path.suffix in TEXT_SUFFIXES
                    else ""
                )
                yield name, text

    return extract_files(files(), repository, commit)


def visible(path: str) -> bool:
    return not any(p.startswith(".") or p in SKIPPED_DIRECTORIES for p in path.split("/"))


def extract_files(
    files: Iterable[tuple[str, str]], repository: str, commit: str
) -> tuple[Evidence, ...]:
    def make(path: str, line: int, kind: EvidenceKind, text: str, authority: Authority) -> Evidence:
        return Evidence(repository, commit, path, line, line, kind, text, authority, 1.0)

    found: list[Evidence] = []
    directories: set[str] = set()
    for path, text in files:
        if path == "README.md":
            found.extend(_setup(text, make))
        if path == "CONTRIBUTING.md":
            found.extend(_rules(text, make))
        directory, slash, _ = path.partition("/")
        if slash and directory not in directories:
            directories.add(directory)
            found.append(make(path, 1, EvidenceKind.DIRECTORY, directory, Authority.SOURCE_TREE))
        for number, line in enumerate(text.split("\n"), start=1):
            if TODO_MARKER in line:
                found.append(
                    make(
                        path, number, EvidenceKind.TODO_MARKER, line.strip(), Authority.SOURCE_TREE
                    )
                )
    return tuple(sorted(found, key=lambda e: (KIND_ORDER[e.kind], e.path, e.line_start)))


def _setup(text: str, make: Maker) -> Iterator[Evidence]:
    for block in parse_markdown(text):
        title = block.heading.lower()
        if block.kind is BlockKind.COMMAND and any(h in title for h in SETUP_HEADINGS):
            yield make(
                "README.md",
                block.line,
                EvidenceKind.SETUP_COMMAND,
                block.text,
                Authority.DOCUMENTATION,
            )


def _rules(text: str, make: Maker) -> Iterator[Evidence]:
    for block in parse_markdown(text):
        if block.kind is BlockKind.ITEM:
            yield make(
                "CONTRIBUTING.md",
                block.line,
                EvidenceKind.CONTRIBUTION_RULE,
                block.text,
                Authority.DOCUMENTATION,
            )
