import type { Evidence, Kind } from "./types";

export function filterEvidence(
  evidence: readonly Evidence[],
  kind: Kind | "all",
  query: string,
): readonly Evidence[] {
  const normalized = query.trim().toLowerCase();
  return evidence.filter(
    (item) =>
      (kind === "all" || item.kind === kind) &&
      (normalized === "" || `${item.path} ${item.text}`.toLowerCase().includes(normalized)),
  );
}
