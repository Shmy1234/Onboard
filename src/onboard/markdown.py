import re
from dataclasses import dataclass
from enum import Enum

HEADING = re.compile(r"^#{1,6}\s+(.*\S)\s*$")
ITEM = re.compile(r"^\s*(?:[-*]|\d+\.)\s+(.*\S)\s*$")
FENCE = "```"


class BlockKind(Enum):
    COMMAND = "command"
    ITEM = "item"


@dataclass(frozen=True, slots=True)
class Block:
    kind: BlockKind
    heading: str
    line: int
    text: str


def parse_markdown(text: str) -> tuple[Block, ...]:
    blocks: list[Block] = []
    heading = ""
    in_fence = False
    for number, raw in enumerate(text.splitlines(), start=1):
        if raw.strip().startswith(FENCE):
            in_fence = not in_fence
        elif in_fence:
            if raw.strip():
                blocks.append(Block(BlockKind.COMMAND, heading, number, raw.strip()))
        elif match := HEADING.match(raw):
            heading = match.group(1)
        elif match := ITEM.match(raw):
            blocks.append(Block(BlockKind.ITEM, heading, number, match.group(1)))
    return tuple(blocks)
