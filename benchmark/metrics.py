from collections.abc import Sequence
from dataclasses import dataclass

GUIDE = "CONTRIBUTING.md"


@dataclass(frozen=True)
class Case:
    question: str
    start: int | None
    end: int | None
    support: str


@dataclass(frozen=True)
class Choice:
    path: str
    start: int
    end: int
    text: str


def validate(case: Case, lines: Sequence[str]) -> None:
    if not isinstance(case.question, str) or not case.question.strip():
        raise ValueError("Invalid question")
    if not isinstance(case.support, str):
        raise ValueError("Invalid support")
    if case.start is None and case.end is None and case.support == "":
        return
    if (
        type(case.start) is not int
        or type(case.end) is not int
        or not 1 <= case.start <= case.end <= len(lines)
    ):
        raise ValueError("Invalid annotation interval")
    if not case.support.strip() or case.support not in "\n".join(lines[case.start - 1 : case.end]):
        raise ValueError("Missing answer support")


def invalid(choice: Choice, lines: Sequence[str]) -> str | None:
    if choice.path != GUIDE:
        return "invalid_path"
    if (
        type(choice.start) is not int
        or type(choice.end) is not int
        or not 1 <= choice.start <= choice.end <= len(lines)
    ):
        return "invalid_line"
    return None


def filter_choice(choice: Choice, lines: Sequence[str], confident: bool) -> Choice | None:
    if not confident or invalid(choice, lines):
        return None
    return (
        choice
        if choice.text.strip() and choice.text in "\n".join(lines[choice.start - 1 : choice.end])
        else None
    )


def assess(case: Case, choice: Choice | None, lines: Sequence[str]) -> str:
    validate(case, lines)
    if choice is None:
        return "refusal" if case.start is None else "miss"
    if error := invalid(choice, lines):
        return error
    matches = (choice.start, choice.end) == (case.start, case.end)
    if matches and case.support in choice.text and filter_choice(choice, lines, True):
        return "hit"
    return "unsupported"


def summarize(results: Sequence[str], answerable: int) -> dict[str, float | None]:
    total = len(results)
    refusals = results.count("refusal")
    answered = total - results.count("miss") - refusals
    hits = results.count("hit")
    return {
        "recall": hits / answerable,
        "coverage": answered / total,
        "abstention": refusals / (total - answerable),
        "accuracy": (hits + refusals) / total,
        **{
            key: results.count(key) / answered if answered else None
            for key in ("invalid_path", "invalid_line", "unsupported")
        },
    }
