import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { usageFor } from "@/server/ai/usage";
import { providers } from "@/server/auth/config";
import { requireViewer } from "@/server/auth/session";
import { allItems, itemHref, workspaceFor } from "@/server/library";

export default async function ShellLayout({ children }: { children: ReactNode }) {
  const viewer = await requireViewer();
  const [usage, workspace] = await Promise.all([usageFor(viewer), workspaceFor(viewer)]);
  const items = await allItems(workspace.id);
  const entries = items.map((item) => ({ label: item.name, href: itemHref(item), hint: item.repository ?? "Library" }));
  return (
    <AppShell viewer={{ name: viewer.name, isGuest: viewer.isGuest }} remaining={usage.remaining} limit={usage.limit} entries={entries} turnstileKey={providers().turnstile}>
      {children}
    </AppShell>
  );
}
