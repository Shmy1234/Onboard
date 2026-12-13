import manifestJson from "@data/runs/manifest.json";
import type { Manifest, RunSummary } from "./types";

export const manifest = manifestJson as unknown as Manifest;

export function runSummary(id: string): RunSummary {
  const run = manifest.runs.find((r) => r.id === id);
  if (!run) throw new Error(`run ${id} is not in the run library`);
  return run;
}

export const SAMPLE_RUN_IDS = ["ask-sample_repo-02-intent", "ask-sample_repo-02-lexical", "ask-notes_repo-08-intent"] as const;

export function pct(value: number | boolean | undefined): string {
  return typeof value === "number" ? `${Math.round(value * 100)}%` : "n/a";
}

export function ratio(value: number | boolean | undefined): string {
  return typeof value === "number" ? value.toFixed(2) : "n/a";
}

export function fixtureMetrics(mode: "intent" | "lexical") {
  const runs = manifest.runs.filter((r) => r.kind === "evaluation" && r.settings.mode === mode);
  function average(key: "recall" | "abstention_accuracy") {
    return pct(runs.reduce((sum, run) => sum + Number(run.metrics[key]), 0) / runs.length);
  }
  return { recall: average("recall"), abstention: average("abstention_accuracy") };
}
