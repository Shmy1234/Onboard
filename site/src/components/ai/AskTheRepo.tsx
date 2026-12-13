"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { CitedAnswer } from "@/components/ai/CitedAnswer";
import { Button } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/icons";
import { createRetriever } from "@/lib/retrieval";
import type { Brief, Excerpt, Mode, RetrievalConfig, Statement } from "@/lib/types";
import { MODE_TITLES } from "@/lib/types";

export interface RepoData {
  readonly name: string;
  readonly brief: Brief;
  readonly excerpts: Readonly<Record<string, Excerpt>>;
  readonly gold: readonly { readonly question: string; readonly runs: Readonly<Record<Mode, string>> }[];
}

const pill = (on: boolean) => `min-h-9 rounded-md border px-3 text-sm ${on ? "border-accent bg-raised text-text" : "border-divider text-muted"}`;

export function AskTheRepo({ repos, config }: { repos: readonly RepoData[]; config: RetrievalConfig }) {
  const [repoName, setRepoName] = useState(repos[0]?.name ?? "");
  const [mode, setMode] = useState<Mode>("intent");
  const [result, setResult] = useState<{ question: string; statements: readonly Statement[] } | null>(null);
  const repo = repos.find((r) => r.name === repoName) ?? repos[0];
  const retriever = useMemo(() => createRetriever(config, mode === "intent"), [config, mode]);
  if (!repo) return null;

  const ask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = String(new FormData(event.currentTarget).get("question") ?? "").trim();
    if (question) setResult(retriever.answer(question, repo.brief));
  };

  const cited = result ? repo.brief.evidence.filter((e) => result.statements.some((s) => s.evidence_ids.includes(e.id))) : [];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap gap-6">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Repository</legend>
          <span aria-hidden className="text-sm text-muted">Repository</span>
          {repos.map((r) => (
            <button key={r.name} type="button" aria-pressed={r.name === repo.name} onClick={() => { setRepoName(r.name); setResult(null); }} className={`${pill(r.name === repo.name)} font-mono`}>{r.name}</button>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">Retrieval mode</legend>
          <span aria-hidden className="text-sm text-muted">Mode</span>
          {(Object.keys(MODE_TITLES) as Mode[]).map((m) => (
            <button key={m} type="button" aria-pressed={m === mode} onClick={() => { setMode(m); setResult(null); }} className={pill(m === mode)}>{MODE_TITLES[m]}</button>
          ))}
        </fieldset>
      </div>
      <section aria-labelledby="gold">
        <h2 id="gold" className="font-display text-lg font-semibold">Gold questions</h2>
        <p className="mt-1 text-sm text-muted">Hand-labelled questions with saved runs and per-question scores.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {repo.gold.map((g) => (
            <li key={g.runs[mode]}>
              <Link href={`/app/ask-the-repo/${g.runs[mode]}`} className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-divider bg-surface px-3 py-2 text-sm hover:border-accent">
                <span>{g.question}</span>
                <ArrowRight />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="free">
        <h2 id="free" className="font-display text-lg font-semibold">Ask your own question</h2>
        <p className="mt-1 text-sm text-muted">Runs in your browser with the TypeScript port of the retriever, which the test suite checks against the Python engine on every gold question.</p>
        <form onSubmit={ask} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="free-q" className="sr-only">Question</label>
          <input id="free-q" name="question" maxLength={300} placeholder="Where are the contribution rules?" className="min-h-11 flex-1 rounded-md border border-divider bg-raised px-3 text-text placeholder:text-muted focus:border-accent" />
          <Button type="submit" variant="primary" icon={<ArrowRight />}>Ask</Button>
        </form>
        {result ? (
          <div className="mt-6" aria-live="polite">
            <p className="mb-3 text-sm text-muted">{MODE_TITLES[mode]} answer for “{result.question}” at commit <span className="font-mono">{repo.brief.commit}</span></p>
            <CitedAnswer statements={result.statements} evidence={cited} excerpts={repo.excerpts} />
          </div>
        ) : null}
      </section>
    </div>
  );
}
