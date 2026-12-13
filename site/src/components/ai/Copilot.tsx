"use client";

import Link from "next/link";
import Script from "next/script";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Citation } from "@/lib/answer";
import { Button } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/icons";

interface Meta {
  readonly citations: readonly Citation[];
  readonly runId: string;
  readonly commit: string;
  readonly stub: boolean;
  readonly remaining: number;
}

const REPOSITORIES = ["sample_repo", "notes_repo"] as const;

export function Copilot({ compact = false, turnstileKey = null, initialRemaining }: { compact?: boolean; turnstileKey?: string | null; initialRemaining: number }) {
  const [repository, setRepository] = useState<string>("sample_repo");
  const [meta, setMeta] = useState<Meta | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(initialRemaining);
  const [focused, setFocused] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const question = String(form.get("question") ?? "").trim();
    if (question.length < 3) {
      setError("Ask a slightly longer question.");
      return;
    }
    setBusy(true);
    setError(null);
    setMeta(null);
    setText("");
    setFocused(null);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, repository, turnstile: String(form.get("cf-turnstile-response") ?? "") }),
      }).catch(() => null);
      if (!response) {
        setError("You appear to be offline. Saved answers in the library still open.");
        return;
      }
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
        if (body.error === "cap") setRemaining(0);
        setError(body.message ?? "Something went wrong. Try again in a minute.");
        return;
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const event = JSON.parse(line) as { type: string; text?: string; message?: string } & Partial<Meta>;
          if (event.type === "meta") {
            setMeta(event as unknown as Meta);
            setRemaining(event.remaining ?? 0);
          } else if (event.type === "delta") setText((t) => t + (event.text ?? ""));
          else if (event.type === "error") setError(event.message ?? "The model did not answer.");
        }
      }
    } catch {
      setError("The stream stopped before the answer finished. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function focusCitation(n: number) {
    setFocused(n);
    listRef.current?.querySelector<HTMLElement>(`[data-cite="${n}"]`)?.focus();
  }

  function render(value: string): ReactNode[] {
    return value.split(/(\[\d+\])/).map((part, index) => {
      const match = /^\[(\d+)\]$/.exec(part);
      if (!match) return part;
      const n = Number(match[1]);
      return (
        <button key={index} type="button" onClick={() => focusCitation(n)} className="mx-0.5 rounded bg-cite px-1 font-mono text-xs text-text underline-offset-2 hover:underline" aria-label={`Show source ${n}`}>
          {n}
        </button>
      );
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span id="repo-label" className="text-muted">Repository</span>
          <div role="radiogroup" aria-labelledby="repo-label" className="flex gap-1">
            {REPOSITORIES.map((name) => (
              <button key={name} type="button" role="radio" aria-checked={repository === name} onClick={() => setRepository(name)} className={`min-h-9 rounded-md border px-3 font-mono text-xs ${repository === name ? "border-accent bg-surface text-text" : "border-divider text-muted"}`}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <label className="sr-only" htmlFor={compact ? "ask-panel-q" : "ask-q"}>Question</label>
        <textarea id={compact ? "ask-panel-q" : "ask-q"} name="question" rows={compact ? 2 : 3} maxLength={500} placeholder="How do I run the tests?" className="w-full resize-y rounded-md border border-divider bg-raised p-3 text-text placeholder:text-muted focus:border-accent" />
        {turnstileKey ? (
          <>
            <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
            <div className="cf-turnstile" data-sitekey={turnstileKey} />
          </>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted" aria-live="polite">{remaining} {remaining === 1 ? "question" : "questions"} left today</p>
          <Button type="submit" variant="primary" icon={<ArrowRight />} disabled={busy || remaining <= 0}>{busy ? "Answering" : "Ask"}</Button>
        </div>
      </form>
      {error ? <p role="alert" className="rounded-md border border-divider bg-surface p-3 text-sm">{error}</p> : null}
      {meta ? (
        <section aria-label="Answer" className="flex flex-col gap-4">
          <div aria-live="polite" className="whitespace-pre-wrap leading-relaxed">{render(text)}{busy ? <span className="text-muted"> …</span> : null}</div>
          {meta.stub ? <p className="text-xs text-muted">No model key is configured, so this answer is assembled directly from the retrieved evidence.</p> : null}
          {meta.citations.length > 0 ? (
            <ol ref={listRef} className="flex flex-col gap-2" aria-label="Sources">
              {meta.citations.map((c) => (
                <li key={c.n} data-cite={c.n} tabIndex={-1} className={`rounded-md border p-3 text-sm transition-colors duration-150 ${focused === c.n ? "border-accent bg-cite" : "border-divider bg-surface"}`}>
                  <p className="font-mono text-xs text-muted">[{c.n}] {c.path}:{c.line}</p>
                  <p className="mt-1">{c.text}</p>
                </li>
              ))}
            </ol>
          ) : null}
          <p className="text-xs text-muted">
            Retrieved at commit <span className="font-mono">{meta.commit}</span>. <Link className="text-accent underline underline-offset-4" href={`/app/repositories/${meta.runId}`}>Open the repository brief</Link>
          </p>
        </section>
      ) : null}
    </div>
  );
}
