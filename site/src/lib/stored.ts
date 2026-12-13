"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function writeStored(key: string, value: string) {
  localStorage.setItem(key, value);
  listeners.forEach((listener) => listener());
}

export function useStored(key: string, fallback: string): string {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? fallback, () => fallback);
}
