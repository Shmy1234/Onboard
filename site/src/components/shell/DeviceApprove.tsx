"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Laptop } from "@/components/ui/icons";

export function DeviceApprove({ initial }: { initial: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const code = String(new FormData(event.currentTarget).get("code") ?? "");
    const response = await fetch("/api/device/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    const body = (await response.json().catch(() => ({}))) as { ok?: boolean; message?: string };
    setMessage(body.ok ? "Connected. Return to the desktop app; it finishes signing in on its own." : (body.message ?? "That did not work."));
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="flex-1 text-sm font-medium">
        Code
        <input name="code" defaultValue={initial} required autoComplete="one-time-code" placeholder="ABCD-EFGH" className="mt-1 block min-h-11 w-full rounded-md border border-divider bg-raised px-3 font-mono uppercase tracking-wider text-text placeholder:text-muted" />
      </label>
      <Button type="submit" variant="primary" icon={<Laptop />} disabled={busy}>Connect app</Button>
      <p role="status" className="text-sm sm:basis-full">{message}</p>
    </form>
  );
}
