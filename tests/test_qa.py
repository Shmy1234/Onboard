from pathlib import Path

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st

from onboard.domain import Authority, Evidence, EvidenceKind
from onboard.extract import extract_evidence
from onboard.qa import LIMIT, answer_question, score, tokens


@pytest.fixture
def evidence(sample_repo: Path) -> tuple[Evidence, ...]:
    return extract_evidence(sample_repo, "sample", "c1")


def cited_locations(question: str, evidence: tuple[Evidence, ...]) -> list[str]:
    by_id = {e.id: e for e in evidence}
    answer = answer_question(question, evidence)
    return [
        f"{by_id[i].path}:{by_id[i].line_start}" for s in answer.statements for i in s.evidence_ids
    ]


def test_tokens_lowercase_drop_stopwords_and_plural_s() -> None:
    assert tokens("How do I run the Tests?") == ("run", "test")


def test_install_question_cites_the_install_command_first(
    evidence: tuple[Evidence, ...],
) -> None:
    located = cited_locations("How do I install this project?", evidence)
    assert located[0] == "README.md:9"
    assert all(loc.startswith("README.md:") for loc in located)


def test_intent_only_question_returns_every_command_of_that_kind(
    evidence: tuple[Evidence, ...],
) -> None:
    located = cited_locations("How do I set it up?", evidence)
    assert located == ["README.md:8", "README.md:9", "README.md:21"]


def test_rule_question_cites_matching_rule_first(evidence: tuple[Evidence, ...]) -> None:
    located = cited_locations("Do I need to open an issue first?", evidence)
    assert located[0] == "CONTRIBUTING.md:5"


def test_unrelated_question_abstains(evidence: tuple[Evidence, ...]) -> None:
    answer = answer_question("Who maintains this project?", evidence)
    assert answer.abstained
    assert answer.statements == ()


def test_every_statement_cites_known_evidence(evidence: tuple[Evidence, ...]) -> None:
    known = {e.id for e in evidence}
    answer = answer_question("How do I set up and test it?", evidence)
    assert answer.statements
    assert all(set(s.evidence_ids) <= known and s.evidence_ids for s in answer.statements)


def test_same_question_same_answer(evidence: tuple[Evidence, ...]) -> None:
    question = "Where is the source code?"
    assert answer_question(question, evidence) == answer_question(question, evidence)


@settings(deadline=None)
@given(st.text(max_size=60))
def test_any_question_returns_only_cited_statements(question: str) -> None:
    folder = Path(__file__).parent / "fixtures" / "sample_repo"
    evidence = extract_evidence(folder, "sample", "c1")
    known = {e.id for e in evidence}
    answer = answer_question(question, evidence)
    assert len(answer.statements) <= 5
    assert all(s.evidence_ids and set(s.evidence_ids) <= known for s in answer.statements)


def test_blank_stopword_and_empty_evidence_questions_abstain(
    evidence: tuple[Evidence, ...],
) -> None:
    for question in ("", "   ", "How do I do it?"):
        answer = answer_question(question, evidence)
        assert answer.abstained
        assert answer.statements == ()
    assert answer_question("How do I install this?", ()).abstained


def test_stemming_preserves_short_words_and_double_s_suffixes() -> None:
    assert tokens("js css class pass tests rules") == (
        "js",
        "css",
        "class",
        "pass",
        "test",
        "rule",
    )


def test_lexical_only_ablation_excludes_intent_boost(evidence: tuple[Evidence, ...]) -> None:
    with_intents = answer_question("How do I set it up?", evidence, use_intents=True)
    lexical_only = answer_question("How do I set it up?", evidence, use_intents=False)
    assert not with_intents.abstained
    assert lexical_only.abstained


def test_ranking_respects_limit_and_deterministic_tie_breaking() -> None:
    items = tuple(
        Evidence(
            "repo",
            "c1",
            "README.md",
            line,
            line,
            EvidenceKind.SETUP_COMMAND,
            f"run task {line}",
            Authority.DOCUMENTATION,
            1.0,
        )
        for line in range(1, LIMIT + 4)
    )
    answer = answer_question("How do I run task?", items)
    assert len(answer.statements) == LIMIT
    assert [s.text for s in answer.statements] == [f"run task {n}" for n in range(1, LIMIT + 1)]


def test_substring_threshold_avoids_short_false_matches() -> None:
    item = Evidence(
        "repo",
        "c1",
        "README.md",
        1,
        1,
        EvidenceKind.SETUP_COMMAND,
        "pytest -q",
        Authority.DOCUMENTATION,
        1.0,
    )
    assert score(tokens("py"), item, use_intents=False) == 0
    assert score(tokens("test"), item, use_intents=False) == 1
