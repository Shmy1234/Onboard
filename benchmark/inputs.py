import hashlib
import json
import re
import stat
from pathlib import Path
from typing import Any

import requests

ROOT = Path("benchmark")
CACHE = Path("artifacts/heldout")


def manifest(name: str) -> Any:
    return json.loads((ROOT / name).read_text(encoding="utf8"))


def location(digest: str) -> Path:
    if not re.fullmatch("[0-9a-f]{64}", digest):
        raise ValueError("Invalid digest")
    path = CACHE / digest
    for part in (CACHE.parent, CACHE, path):
        if part.is_symlink() or (
            part.exists()
            and getattr(part.lstat(), "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT
        ):
            raise ValueError("Linked input")
    return path


def read(digest: str) -> bytes:
    data = location(digest).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"Digest mismatch for {digest}")
    return data


def fetch(url: str, digest: str) -> None:

    path = location(digest)
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        response = requests.get(url, timeout=120)
        response.raise_for_status()
        if hashlib.sha256(response.content).hexdigest() != digest:
            raise ValueError(f"Unexpected bytes for {url}")
        with path.open("xb") as stream:
            stream.write(response.content)
    read(digest)


def download() -> None:
    for row in manifest("cases.json"):
        base = f"https://raw.githubusercontent.com/{row['repo']}/{row['commit']}"
        for path, digest in (row["source"], row["terms"]):
            fetch(f"{base}/{path}", digest)
    for model, row in manifest("models.json").items():
        base = f"https://huggingface.co/Xenova/{model}/resolve/{row['commit']}"
        for path, digest in row["files"].items():
            fetch(f"{base}/{path}", digest)


if __name__ == "__main__":
    download()
