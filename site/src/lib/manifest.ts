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

export function fixtureMetrics(mode: "intent" | "lexical", source = manifest.runs) {
  const runs = source.filter((r) => r.kind === "evaluation" && r.settings.mode === mode);
  function average(key: "recall" | "abstention_accuracy") {
    if (!runs.length) return "n/a";
    let total = 0;
    for (const run of runs) {
      const value = run.metrics[key];
      if (typeof value !== "number" || !Number.isFinite(value)) return "n/a";
      total += value;
    }
    return pct(total / runs.length);
  }
  return { recall: average("recall"), abstention: average("abstention_accuracy") };
}
