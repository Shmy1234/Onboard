from collections.abc import Callable, Iterator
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
    def make(path: str, line: int, kind: EvidenceKind, text: str, authority: Authority) -> Evidence:
        return Evidence(repository, commit, path, line, line, kind, text, authority, 1.0)

    found = [
        *_setup(root, make),
        *_rules(root, make),
        *_directories(root, make),
        *_todos(root, make),
    ]
    return tuple(sorted(found, key=lambda e: (KIND_ORDER[e.kind], e.path, e.line_start)))


def _setup(root: Path, make: Maker) -> Iterator[Evidence]:
    readme = root / "README.md"
    if not _contained(readme, root):
        return
    for block in parse_markdown(readme.read_text(encoding="utf-8")):
        title = block.heading.lower()
        if block.kind is BlockKind.COMMAND and any(h in title for h in SETUP_HEADINGS):
            yield make(
                "README.md",
                block.line,
                EvidenceKind.SETUP_COMMAND,
                block.text,
                Authority.DOCUMENTATION,
            )


def _rules(root: Path, make: Maker) -> Iterator[Evidence]:
    contributing = root / "CONTRIBUTING.md"
    if not _contained(contributing, root):
        return
    for block in parse_markdown(contributing.read_text(encoding="utf-8")):
        if block.kind is BlockKind.ITEM:
            yield make(
                "CONTRIBUTING.md",
                block.line,
                EvidenceKind.CONTRIBUTION_RULE,
                block.text,
                Authority.DOCUMENTATION,
            )


def _visible(path: Path, root: Path) -> bool:
    parts = path.relative_to(root).parts
    hidden = any(p.startswith(".") or p in SKIPPED_DIRECTORIES for p in parts)
    return not hidden and (path.is_dir() or _contained(path, root))


def _contained(path: Path, root: Path) -> bool:
    return path.is_file() and path.resolve().is_relative_to(root.resolve())


def _directories(root: Path, make: Maker) -> Iterator[Evidence]:
    for directory in sorted(p for p in root.iterdir() if p.is_dir() and _visible(p, root)):
        files = sorted(f for f in directory.rglob("*") if f.is_file() and _visible(f, root))
        if files:
            relative = files[0].relative_to(root).as_posix()
            yield make(relative, 1, EvidenceKind.DIRECTORY, directory.name, Authority.SOURCE_TREE)


def _todos(root: Path, make: Maker) -> Iterator[Evidence]:
    for path in sorted(p for p in root.rglob("*") if p.is_file() and _visible(p, root)):
        if path.suffix not in TEXT_SUFFIXES:
            continue
        lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
        for number, line in enumerate(lines, start=1):
            if TODO_MARKER in line:
                yield make(
                    path.relative_to(root).as_posix(),
                    number,
                    EvidenceKind.TODO_MARKER,
                    line.strip(),
                    Authority.SOURCE_TREE,
                )
