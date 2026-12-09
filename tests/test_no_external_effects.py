import ast
from pathlib import Path

FORBIDDEN = {"socket", "urllib", "http", "requests", "httpx", "ftplib", "smtplib", "ssl"}
PACKAGE = Path(__file__).parents[1] / "src" / "onboard"


def imported_modules(path: Path) -> set[str]:
    names: set[str] = set()
    for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
        if isinstance(node, ast.Import):
            names.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module:
            names.add(node.module.split(".")[0])
    return names


def test_package_imports_no_network_modules() -> None:
    offenders = {p.name: imported_modules(p) & FORBIDDEN for p in PACKAGE.glob("*.py")}
    assert {k: v for k, v in offenders.items() if v} == {}
