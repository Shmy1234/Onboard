import argparse
import json
import sqlite3
import subprocess
import sys
from collections.abc import Callable, Sequence
from pathlib import Path
from typing import TextIO

from onboard.brief import brief_to_dict, build_brief
from onboard.evaluation import MEASURED_LABEL, evaluate_brief
from onboard.extract import extract_evidence
from onboard.store import SqliteEvidenceStore

CommitResolver = Callable[[Path], str]
MISSING_FOLDER = 2


def git_head(folder: Path) -> str:
    result = subprocess.run(
        ["git", "-C", str(folder), "rev-parse", "HEAD"],
        capture_output=True,
        text=True,
        check=True,
    )
    return result.stdout.strip()


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="onboard")
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("brief", "evaluate"):
        command = commands.add_parser(name)
        command.add_argument("folder", type=Path)
        command.add_argument("--repository")
        command.add_argument("--commit")
    commands.choices["brief"].add_argument("--out", type=Path)
    commands.choices["brief"].add_argument("--db", type=Path)
    commands.choices["evaluate"].add_argument("--gold", type=Path, required=True)
    return parser


def main(
    argv: Sequence[str] | None = None,
    resolve_commit: CommitResolver = git_head,
    stdout: TextIO | None = None,
) -> int:
    out = stdout or sys.stdout
    args = _parser().parse_args(argv)
    folder: Path = args.folder
    if not folder.is_dir():
        return MISSING_FOLDER
    repository = args.repository or folder.resolve().name
    commit = args.commit or resolve_commit(folder)
    evidence = extract_evidence(folder, repository, commit)
    brief = build_brief(repository, commit, evidence)
    if args.command == "evaluate":
        gold = json.loads(args.gold.read_text(encoding="utf-8"))
        scores = evaluate_brief(brief, gold)
        payload = {"label": MEASURED_LABEL} | {
            name: {"precision": s.precision, "recall": s.recall} for name, s in scores.items()
        }
    else:
        payload = brief_to_dict(brief)
        if args.db:
            SqliteEvidenceStore(sqlite3.connect(args.db)).save(repository, commit, evidence)
    text = json.dumps(payload, indent=2)
    if args.command == "brief" and args.out:
        args.out.write_text(text + "\n", encoding="utf-8")
    out.write(text + "\n")
    return 0
