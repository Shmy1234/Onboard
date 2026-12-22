import argparse
import json
import os
import sqlite3
import subprocess
import sys
from collections.abc import Callable, Sequence
from pathlib import Path
from typing import Any, TextIO

from onboard.brief import brief_to_dict, build_brief
from onboard.domain import Evidence
from onboard.evaluation import MEASURED_LABEL, evaluate_brief
from onboard.export import qa_report, write_web_data
from onboard.extract import extract_evidence, extract_files
from onboard.git_tree import blob_requests, read_blobs, regular_files
from onboard.qa import answer_question
from onboard.store import SqliteEvidenceStore

CommitResolver = Callable[[Path], str]
MISSING_FOLDER = 2
STALE_EVIDENCE = 3
FOLDER_COMMANDS = ("brief", "evaluate", "ask")
FIXTURE_COMMANDS = ("evaluate-qa", "export-web")


class StaleEvidenceError(Exception):
    def __init__(self, error: str, detail: str) -> None:
        super().__init__(detail)
        self.error = error
        self.detail = detail


def _git(folder: Path, *args: str, requests: bytes | None = None) -> bytes:
    try:
        return subprocess.run(
            ["git", "--no-replace-objects", "-C", str(folder), *args],
            capture_output=True,
            input=requests,
            env={**os.environ, "GIT_NO_LAZY_FETCH": "1"},
            check=True,
        ).stdout
    except OSError as missing:
        raise StaleEvidenceError(
            "git_unavailable", "git is not installed or not on PATH"
        ) from missing
    except subprocess.CalledProcessError as failed:
        raise StaleEvidenceError(
            "git_read_failed", f"Cannot read committed evidence (git {args[0]} failed)"
        ) from failed


def git_head(folder: Path) -> str:
    root = os.fsdecode(_git(folder, "rev-parse", "--show-toplevel").removesuffix(b"\n"))
    if not root or Path(root).resolve() != folder.resolve():
        raise StaleEvidenceError("not_a_repository", f"{folder} is not a git repository root")
    changes = _git(folder, "status", "--porcelain", "--untracked-files=all")
    if changes:
        detail = changes.decode("utf-8", errors="replace").strip()
        raise StaleEvidenceError("stale_evidence", f"working tree differs from HEAD: {detail}")
    return _git(folder, "rev-parse", "--verify", "HEAD^{commit}").strip().decode("ascii")


def _git_evidence(folder: Path, repository: str, commit: str) -> tuple[Evidence, ...]:
    try:
        files = dict(regular_files(_git(folder, "ls-tree", "-rz", commit)))
        output = _git(folder, "cat-file", "--batch-command", requests=blob_requests(files))
        return extract_files(read_blobs(files, output), repository, commit)
    except ValueError as error:
        raise StaleEvidenceError("git_read_failed", "Cannot read committed evidence") from error


def _snapshot(
    args: argparse.Namespace, repository: str, resolve_commit: CommitResolver
) -> tuple[str, tuple[Evidence, ...]]:
    folder: Path = args.folder
    try:
        (folder / ".git").lstat()
    except FileNotFoundError:
        if args.commit is None and resolve_commit is git_head:
            raise StaleEvidenceError(
                "not_a_repository", f"{folder} is not a git repository root"
            ) from None
        commit = args.commit or resolve_commit(folder)
        if args.command == "ask" and args.db:
            cached = SqliteEvidenceStore(sqlite3.connect(args.db)).load(repository, commit)
            if cached:
                return commit, cached
        return commit, extract_evidence(folder, repository, commit)
    except OSError as error:
        raise StaleEvidenceError("stale_evidence", "Cannot inspect repository") from error
    head = git_head(folder)
    if args.commit is not None and args.commit != head:
        raise StaleEvidenceError("stale_evidence", f"requested {args.commit} is not HEAD")
    return head, _git_evidence(folder, repository, head)


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="onboard")
    commands = parser.add_subparsers(dest="command", required=True)
    for name in FOLDER_COMMANDS:
        command = commands.add_parser(name)
        command.add_argument("folder", type=Path)
        command.add_argument("--repository")
        command.add_argument("--commit")
    for name in FIXTURE_COMMANDS:
        command = commands.add_parser(name)
        command.add_argument("--fixtures", type=Path, required=True)
        command.add_argument("--gold", type=Path, required=True)
        command.add_argument("--brief-gold", action="append", default=[])
        command.add_argument("--out", type=Path, required=name == "export-web")
    commands.choices["ask"].add_argument("question")
    commands.choices["ask"].add_argument("--db", type=Path)
    commands.choices["brief"].add_argument("--out", type=Path)
    commands.choices["brief"].add_argument("--db", type=Path)
    commands.choices["evaluate"].add_argument("--gold", type=Path, required=True)
    return parser


def _read_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def _brief_gold(pairs: Sequence[str]) -> dict[str, Any]:
    return {name: _read_json(Path(path)) for name, path in (p.split("=", 1) for p in pairs)}


def _ask(
    args: argparse.Namespace, repository: str, commit: str, evidence: tuple[Evidence, ...]
) -> dict[str, Any]:
    answer = answer_question(args.question, evidence)
    cited = {i for s in answer.statements for i in s.evidence_ids}
    payload = brief_to_dict(build_brief(repository, commit, evidence))
    return {
        "repository": repository,
        "commit": commit,
        "question": answer.question,
        "abstained": answer.abstained,
        "statements": [
            {"section": s.section.value, "text": s.text, "evidence_ids": list(s.evidence_ids)}
            for s in answer.statements
        ],
        "cited_evidence": [e for e in payload["evidence"] if e["id"] in cited],
    }


def _folder_command(args: argparse.Namespace, resolve_commit: CommitResolver) -> dict[str, Any]:
    folder: Path = args.folder
    repository = args.repository or folder.resolve().name
    commit, evidence = _snapshot(args, repository, resolve_commit)
    if args.command != "evaluate" and args.db:
        SqliteEvidenceStore(sqlite3.connect(args.db)).save(repository, commit, evidence)
    if args.command == "ask":
        return _ask(args, repository, commit, evidence)
    brief = build_brief(repository, commit, evidence)
    if args.command == "evaluate":
        scores = evaluate_brief(brief, _read_json(args.gold))
        return {"label": MEASURED_LABEL} | {
            name: {"precision": s.precision, "recall": s.recall} for name, s in scores.items()
        }
    return brief_to_dict(brief)


def _fixture_command(args: argparse.Namespace) -> dict[str, Any]:
    gold = _read_json(args.gold)
    report = qa_report(args.fixtures, gold, _brief_gold(args.brief_gold))
    if args.command == "export-web":
        written = write_web_data(args.fixtures, args.out, gold, report)
        return {"written": [p.as_posix() for p in written]}
    return report


def main(
    argv: Sequence[str] | None = None,
    resolve_commit: CommitResolver = git_head,
    stdout: TextIO | None = None,
) -> int:
    out = stdout or sys.stdout
    args = _parser().parse_args(argv)
    if args.command in FIXTURE_COMMANDS:
        payload = _fixture_command(args)
    elif not args.folder.is_dir():
        return MISSING_FOLDER
    else:
        try:
            payload = _folder_command(args, resolve_commit)
        except StaleEvidenceError as stale:
            out.write(json.dumps({"error": stale.error, "detail": stale.detail}) + "\n")
            return STALE_EVIDENCE
    text = json.dumps(payload, indent=2)
    if args.command in ("brief", "evaluate-qa") and args.out:
        args.out.write_text(text + "\n", encoding="utf-8")
    out.write(text + "\n")
    return 0
