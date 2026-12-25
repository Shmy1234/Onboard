from collections.abc import Iterator
from io import BytesIO
from pathlib import PurePosixPath

from onboard.extract import TEXT_SUFFIXES, visible


def regular_files(tree: bytes) -> Iterator[tuple[str, bytes]]:
    for record in tree.removesuffix(b"\0").split(b"\0"):
        if not record:
            continue
        metadata, raw_path = record.split(b"\t", 1)
        mode, kind, oid = metadata.split()
        if mode in (b"100644", b"100755") and kind == b"blob":
            path = raw_path.decode("utf-8")
            if visible(path):
                yield path, oid


def blob_requests(files: dict[str, bytes]) -> bytes:
    return b"".join(
        (b"contents " if PurePosixPath(path).suffix in TEXT_SUFFIXES else b"info ") + oid + b"\n"
        for path, oid in files.items()
    )


def read_blobs(files: dict[str, bytes], output: bytes) -> Iterator[tuple[str, str]]:
    stream = BytesIO(output)
    for path, oid in files.items():
        actual, kind, size = stream.readline().split()
        if actual != oid or kind != b"blob" or not size.isdigit():
            raise ValueError("unexpected blob header")
        if PurePosixPath(path).suffix not in TEXT_SUFFIXES:
            yield path, ""
            continue
        data = stream.read(int(size))
        if stream.read(1) != b"\n":
            raise ValueError("incomplete blob")
        yield path, data.decode("utf-8", errors="replace")
    if stream.read(1):
        raise ValueError("unexpected blob data")
