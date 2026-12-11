from onboard.markdown import BlockKind, parse_markdown

SAMPLE = """# Title

## Install

```
pip install x
pytest
```

- not a command

## Rules

- first rule
* second rule
1. third rule
"""


def test_fenced_lines_become_command_blocks_under_their_heading() -> None:
    blocks = [b for b in parse_markdown(SAMPLE) if b.kind is BlockKind.COMMAND]
    assert [(b.heading, b.line, b.text) for b in blocks] == [
        ("Install", 6, "pip install x"),
        ("Install", 7, "pytest"),
    ]


def test_list_items_outside_fences_become_item_blocks() -> None:
    blocks = [b for b in parse_markdown(SAMPLE) if b.kind is BlockKind.ITEM]
    assert [(b.heading, b.line, b.text) for b in blocks] == [
        ("Install", 10, "not a command"),
        ("Rules", 14, "first rule"),
        ("Rules", 15, "second rule"),
        ("Rules", 16, "third rule"),
    ]


def test_headings_inside_fences_are_ignored() -> None:
    text = "## Real\n\n```\n# comment\n```\n\n- item\n"
    blocks = parse_markdown(text)
    assert {b.heading for b in blocks} == {"Real"}


def test_empty_markdown_and_blank_fenced_lines_are_ignored() -> None:
    assert parse_markdown("") == ()
    text = "## Setup\n\n```bash\n\n  pip install -e .  \n\n```\n"
    blocks = parse_markdown(text)
    assert [(b.kind, b.heading, b.line, b.text) for b in blocks] == [
        (BlockKind.COMMAND, "Setup", 5, "pip install -e .")
    ]


def test_ordered_lists_and_unclosed_fences_preserve_line_numbers() -> None:
    text = "### Development\n10. Run checks\n```sh\npytest -q\n"
    blocks = parse_markdown(text)
    assert [(b.kind, b.heading, b.line, b.text) for b in blocks] == [
        (BlockKind.ITEM, "Development", 2, "Run checks"),
        (BlockKind.COMMAND, "Development", 4, "pytest -q"),
    ]
