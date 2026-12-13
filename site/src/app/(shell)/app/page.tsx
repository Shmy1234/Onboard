import Link from "next/link";
import { Card, DataLabel, Metric, PageHeader } from "@/components/ui/Page";
import { Chart, FileText, Repo, Star } from "@/components/ui/icons";
import { manifest, pct, runSummary } from "@/lib/manifest";
import { requireViewer } from "@/server/auth/session";
import { allItems, itemHref, recentItems, workspaceFor } from "@/server/library";

export const metadata = { title: "Dashboard" };

const FEATURES = [
  { href: "/app/repositories", title: "Repositories", body: "Read the cited onboarding brief for each fixture repository.", icon: Repo },
  { href: "/app/ask-the-repo", title: "Ask the repo", body: "Ask a question and get statements that cite a file and line, or an abstention.", icon: FileText },
  { href: "/app/evaluation", title: "Evaluation", body: "See precision, recall and abstention on hand-labelled questions.", icon: Chart },
];

export default async function Dashboard() {
  const viewer = await requireViewer();
  const items = await allItems((await workspaceFor(viewer)).id);
  const recent = recentItems(items, 5);
  const starred = items.filter((i) => i.starred).slice(0, 5);
  const intent = runSummary("eval-sample_repo-intent").metrics;
  const lexical = runSummary("eval-sample_repo-lexical").metrics;
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={viewer.isGuest ? "Welcome to the demo" : `Welcome back, ${viewer.name}`} description="Pick up a saved run, or ask a fixture repository something new." />
      <div className="grid gap-4 sm:grid-cols-3">
        {FEATURES.map(({ href, title, body, icon: Icon }) => (
          <Link key={href} href={href} className="group rounded-lg border border-divider bg-surface p-4 transition-transform duration-150 hover:-translate-y-0.5 hover:border-accent motion-reduce:transform-none">
            <span className="text-accent"><Icon /></span>
            <h2 className="mt-2 font-display text-lg font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </Link>
        ))}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Metric label="Recall, intent-aware, sample_repo" value={pct(intent.recall)} />
        <Metric label="Recall, lexical-only, sample_repo" value={pct(lexical.recall)} />
        <Metric label="Abstention accuracy, intent-aware" value={pct(intent.abstention_accuracy)} />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg font-semibold">Recent</h2>
          <ItemList items={recent} empty="Nothing opened yet." />
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Star /> Starred</h2>
          <ItemList items={starred} empty="Star a run in the library to pin it here." />
        </Card>
      </div>
      <DataLabel text={manifest.label} />
    </div>
  );
}

function ItemList({ items, empty }: { items: Awaited<ReturnType<typeof allItems>>; empty: string }) {
  if (items.length === 0) return <p className="mt-3 text-sm text-muted">{empty}</p>;
  return (
    <ul className="mt-3 divide-y divide-divider">
      {items.map((item) => (
        <li key={item.id}>
          <Link href={itemHref(item)} className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm hover:text-accent">
            <span className="truncate">{item.name}</span>
            <span className="shrink-0 font-mono text-xs text-muted">{item.repository}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
