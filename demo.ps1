$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$py = if (Test-Path ".venv\Scripts\python.exe") { ".venv\Scripts\python.exe" } else { "python" }
$fixtures = "tests/fixtures"
& $py -m onboard export-web --fixtures $fixtures --gold "$fixtures/qa_gold.json" --out web/public/data | Out-Null
& $py -m onboard evaluate-qa --fixtures $fixtures --gold "$fixtures/qa_gold.json" --brief-gold "sample_repo=$fixtures/gold.json" --out docs/results/qa-eval.json | Out-Null
Set-Location web
if (-not (Test-Path node_modules)) { npm ci }
npm run dev -- --open
