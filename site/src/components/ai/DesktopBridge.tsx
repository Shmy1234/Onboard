"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CitedAnswer } from "@/components/ai/CitedAnswer";
import { Button } from "@/components/ui/Button";
import { ArrowRight, Folder, Laptop } from "@/components/ui/icons";
import type { LocalAnswer } from "@/lib/local-run";

interface DesktopApi {
  pickFolder(): Promise<string | null>;
  ask(folder: string, question: string): Promise<{ ok: boolean; answer?: LocalAnswer; error?: string; detail?: string }>;
  status(): Promise<{ signedIn: boolean }>;
  deviceStart(): Promise<{ ok: boolean; handle?: string; userCode?: string; verificationUri?: string }>;
  devicePoll(handle: string): Promise<{ status: string }>;
  push(answer: LocalAnswer): Promise<{ ok: boolean; itemId?: string; error?: string; message?: string }>;
}

declare global {
  interface Window {
    onboardDesktop?: DesktopApi;
  }
}

const ERRORS: Record<string, string> = {
  missing_folder: "That folder does not exist or is not readable.",
  stale_evidence: "Files changed since the last commit. Commit or restore your changes and try again.",
  git_unavailable: "Git is unavailable. Check your PATH and try again.",
  rejected: "The app refused that folder. Pick it again with the folder button.",
};

export function DesktopBridge({ guest }: { guest: boolean }) {
  const [api, setApi] = useState<DesktopApi | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [folder, setFolder] = useState<string | null>(null);
  const [answer, setAnswer] = useState<LocalAnswer | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const selection = useRef(0);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const desktop = window.onboardDesktop;
    if (!desktop) return;
    void desktop.status().then((s) => {
      setApi(desktop);
      setSignedIn(s.signedIn);
    });
  }, []);

  if (!api) return null;

  async function connect() {
    if (!api) return;
    const started = await api.deviceStart();
    if (!started.ok || !started.handle || !started.userCode) {
      setMessage("Could not start sign-in. Check your connection.");
      return;
    }
    setCode(started.userCode);
    if (!guest) await fetch("/api/device/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: started.userCode }) });
    for (let i = 0; i < 60; i += 1) {
      const { status } = await api.devicePoll(started.handle);
      if (status === "approved") {
        setSignedIn(true);
        setCode(null);
        setMessage("The desktop app is connected to your library.");
        return;
      }
      if (status !== "pending") break;
      await new Promise((r) => setTimeout(r, 2000));
    }
    setMessage("The code expired. Start sign-in again.");
    setCode(null);
  }

  async function chooseFolder() {
    if (!api || busy || picking) return;
    setPicking(true);
    try {
      const selected = await api.pickFolder();
      if (!selected) return;
      selection.current += 1;
      setAnswer(null);
      setMessage(null);
      setFolder(selected);
    } catch {
      setMessage("Could not open the folder picker. Try again.");
    } finally {
      setPicking(false);
    }
  }

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!api || !folder || busy) return;
    const question = String(new FormData(event.currentTarget).get("question") ?? "").trim();
    if (!question) return;
    setAnswer(null);
    setBusy(true);
    setMessage(null);
    const requested = selection.current;
    try {
      const result = await api.ask(folder, question);
      if (requested !== selection.current) return;
      if (result.ok && result.answer) setAnswer(result.answer);
      else setMessage(ERRORS[result.error ?? ""] ?? result.detail ?? "The engine could not answer.");
    } catch {
      if (requested === selection.current) setMessage("The engine could not answer.");
    } finally {
      setBusy(false);
    }
  }

  async function push() {
    if (!api || !answer) return;
    const result = await api.push(answer);
    if (result.ok) setMessage("Pushed to your library, in the Desktop runs folder.");
    else if (result.error === "signed_out") {
      setSignedIn(false);
      setMessage("Sign in again to push.");
    } else setMessage(result.message ?? "Could not push the run.");
  }

  return (
    <section aria-labelledby="local" className="mb-10 rounded-lg border border-accent/50 bg-surface p-5">
      <h2 id="local" className="flex items-center gap-2 font-display text-lg font-semibold"><Laptop /> Run locally</h2>
      <p className="mt-1 text-sm text-muted">The desktop app runs the Python engine on a folder you pick. Nothing leaves your machine until you press Push to Library.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="button" icon={<Folder />} disabled={busy || picking} onClick={chooseFolder}>{folder ? "Change folder" : "Choose a repository"}</Button>
        <span className="truncate font-mono text-xs text-muted">{folder ?? "No folder chosen"}</span>
      </div>
      {folder ? (
        <form onSubmit={ask} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="local-q" className="sr-only">Question about your repository</label>
          <input id="local-q" name="question" maxLength={300} placeholder="How do I run the tests?" className="min-h-11 flex-1 rounded-md border border-divider bg-raised px-3" />
          <Button type="submit" variant="primary" icon={<ArrowRight />} disabled={busy}>{busy ? "Running" : "Run locally"}</Button>
        </form>
      ) : null}
      {message ? <p role="status" className="mt-3 text-sm">{message}</p> : null}
      {code ? <p className="mt-3 text-sm">Your code is <span className="font-mono font-semibold">{code}</span>. {guest ? <>Approve it from your own account at <Link className="text-accent underline" href="/app/device">Desktop sign-in</Link>.</> : "Approving…"}</p> : null}
      {answer ? (
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">{answer.repository} at commit <span className="font-mono">{answer.commit}</span></p>
            {signedIn ? <Button type="button" variant="primary" onClick={push}>Push to Library</Button> : <Button type="button" onClick={connect}>Sign in with a code to push</Button>}
          </div>
          <CitedAnswer statements={answer.statements} evidence={answer.cited_evidence} excerpts={{}} />
        </div>
      ) : null}
    </section>
  );
}
