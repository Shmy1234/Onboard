# Onboard progress

## Current state, 13 December 2026

- Branch `redesign/site` adds the Next.js 16 site in `site/` (Better Auth, Drizzle/Postgres, guest demo, workspace library, cited-answer copilot, AI chat, mountain scenery, and seeded engine runs in `site/data/runs/`).
- The Electron 45 desktop app in `desktop/` now loads the site UI, runs the local Python engine over an allowlisted folder, signs in via device code, and pushes runs to the library.
- Existing Python engine, tests, and `./verify --fast` remain green.
- Older session notes were removed to keep this file short. Read them with `git log -p -- PROGRESS.md`.

## Next

- Owner review of the draft redesign PR (hero copy, screenshots, and `protected-change` label for `site/package-lock.json` and `.github/workflows/site.yml`).
- Provision Neon `DATABASE_URL`, `BETTER_AUTH_SECRET`, and optional `OPENAI_API_KEY` / OAuth / Resend / Turnstile secrets at deploy time.
