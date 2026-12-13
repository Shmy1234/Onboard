"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveRun } from "@/server/library/actions";
import { Button } from "@/components/ui/Button";
import { Plus } from "@/components/ui/icons";

export function SaveButton({ runId, guest }: { runId: string; guest: boolean }) {
  const [state, setState] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (guest) {
    return (
      <Link href={`/sign-up?duplicate=${encodeURIComponent(runId)}`} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-divider px-4 text-sm font-medium hover:border-accent">
        <Plus /> Duplicate to my workspace
      </Link>
    );
  }
  return (
    <span className="inline-flex items-center gap-3">
      <Button type="button" icon={<Plus />} disabled={pending} onClick={() => start(async () => setState((await saveRun(runId)).ok ? "Saved to your library" : "Could not save"))}>
        Save to library
      </Button>
      <span role="status" className="text-sm text-muted">{state}</span>
    </span>
  );
}
