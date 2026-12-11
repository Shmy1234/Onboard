import type { Index, RepositoryData } from "./types";

export type Loaded<T> =
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly message: string }
  | { readonly status: "ready"; readonly value: T };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseIndex(raw: unknown): Index {
  if (!isRecord(raw) || !Array.isArray(raw["repositories"]) || !isRecord(raw["retrieval"])) {
    throw new Error("index.json does not have the expected shape");
  }
  return raw as unknown as Index;
}

export function parseRepository(raw: unknown): RepositoryData {
  if (!isRecord(raw) || !isRecord(raw["brief"]) || !isRecord(raw["excerpts"])) {
    throw new Error("repository file does not have the expected shape");
  }
  return raw as unknown as RepositoryData;
}

async function fetchJson(path: string): Promise<unknown> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${path}`);
  if (!response.ok) throw new Error(`${path}: HTTP ${String(response.status)}`);
  return response.json();
}

export const loadIndex = async (): Promise<Index> => parseIndex(await fetchJson("index.json"));

export const loadRepository = async (name: string): Promise<RepositoryData> =>
  parseRepository(await fetchJson(`${encodeURIComponent(name)}.json`));
