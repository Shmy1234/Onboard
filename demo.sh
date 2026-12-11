#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
if [ -x .venv/bin/python ]; then PY=.venv/bin/python; elif [ -x .venv/Scripts/python.exe ]; then PY=.venv/Scripts/python.exe; else PY=python3; fi
F=tests/fixtures
"$PY" -m onboard export-web --fixtures "$F" --gold "$F/qa_gold.json" --out web/public/data >/dev/null
"$PY" -m onboard evaluate-qa --fixtures "$F" --gold "$F/qa_gold.json" --brief-gold "sample_repo=$F/gold.json" --out docs/results/qa-eval.json >/dev/null
cd web
[ -d node_modules ] || npm ci
npm run dev -- --open
