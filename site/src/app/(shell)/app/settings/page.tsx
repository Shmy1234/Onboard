import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Card, Metric, PageHeader } from "@/components/ui/Page";
import { dayKey } from "@/lib/quota";
import { usageFor } from "@/server/ai/usage";
import { auth } from "@/server/auth";
import { providers } from "@/server/auth/config";
import { requireViewer } from "@/server/auth/session";
import { db, schema } from "@/server/db";

export const metadata = { title: "Settings" };

export default async function Settings() {
  const viewer = await requireViewer();
  const usage = await usageFor(viewer);
  const accounts = viewer.isGuest ? [] : await auth().api.listUserAccounts({ headers: await headers() }).catch(() => []);
  const linked = new Set(accounts.map((a) => a.providerId));
  const available = providers();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Settings" />
      <div className="flex flex-col gap-6">
        <Card>
          <h2 className="font-display text-lg font-semibold">Profile</h2>
          <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
            <dt className="text-muted">Name</dt><dd>{viewer.name}</dd>
            <dt className="text-muted">Email</dt><dd>{viewer.email}</dd>
          </dl>
        </Card>
        <Card>
          <h2 className="font-display text-lg font-semibold">Linked accounts</h2>
          <ul className="mt-3 flex flex-col gap-1 text-sm">
            <li>Email and password: {linked.has("credential") || viewer.isGuest ? "linked" : "not set"}</li>
            {available.github ? <li>GitHub: {linked.has("github") ? "linked" : "not linked"}</li> : null}
            {available.google ? <li>Google: {linked.has("google") ? "linked" : "not linked"}</li> : null}
          </ul>
        </Card>
        <Card>
          <h2 className="font-display text-lg font-semibold">Theme</h2>
          <div className="mt-3 flex items-center gap-3 text-sm"><ThemeToggle /> Follows your system until you choose.</div>
        </Card>
        <Card>
          <h2 className="font-display text-lg font-semibold">Usage left today</h2>
          <p className="mt-2 text-sm">{usage.remaining} of {usage.limit} AI questions. Resets at midnight UTC.</p>
        </Card>
        <Card>
          <h2 className="font-display text-lg font-semibold">Desktop sign-in</h2>
          <p className="mt-2 text-sm text-muted">Connect the Windows app so it can push answers to your library.</p>
          <Link href="/app/device" className="mt-3 inline-flex min-h-11 items-center rounded-md border border-divider px-4 text-sm font-medium hover:border-accent">Enter a code</Link>
        </Card>
        {viewer.isAdmin ? <Admin /> : null}
      </div>
    </div>
  );
}

async function Admin() {
  const database = db();
  const [resets, usage] = await Promise.all([
    database.select().from(schema.guestResets).orderBy(desc(schema.guestResets.at)).limit(7),
    database.select({ total: sql<number>`coalesce(sum(${schema.aiUsage.count}), 0)::int`, keys: sql<number>`count(*)::int` }).from(schema.aiUsage).where(sql`${schema.aiUsage.day} = ${dayKey(new Date())}`),
  ]);
  return (
    <Card>
      <h2 className="font-display text-lg font-semibold">Admin</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Metric label="AI requests today" value={String(usage[0]?.total ?? 0)} />
        <Metric label="Usage keys today" value={String(usage[0]?.keys ?? 0)} />
      </div>
      <h3 className="mt-4 font-medium">Guest resets</h3>
      <ul className="mt-2 text-sm">
        {resets.length === 0 ? <li className="text-muted">No resets recorded yet.</li> : null}
        {resets.map((r) => <li key={r.id} className="font-mono text-xs">{r.at.toISOString()} · {r.items} items</li>)}
      </ul>
    </Card>
  );
}
