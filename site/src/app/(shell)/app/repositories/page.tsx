import Link from "next/link";
import { DataLabel, PageHeader } from "@/components/ui/Page";
import { manifest } from "@/lib/manifest";
import { listRuns } from "@/server/runs";

export const metadata = { title: "Repositories" };

export default async function Repositories() {
  const runs = await listRuns("repository");
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Repositories" description="Each fixture repository was scanned once. The brief lists setup steps, contribution rules, an architecture map and good first areas, each tied to a file and line." />
      <div className="grid gap-4 md:grid-cols-2">
        {runs.map((run) => (
          <Link key={run.id} href={`/app/repositories/${run.id}`} className="rounded-lg border border-divider bg-surface p-5 transition-transform duration-150 hover:-translate-y-0.5 hover:border-accent motion-reduce:transform-none">
            <h2 className="font-mono text-lg">{run.repository}</h2>
            <p className="mt-1 text-xs text-muted">commit {run.commit}</p>
            <dl className="mt-4 grid grid-cols-4 gap-3 text-sm">
              {(["files", "evidence", "statements", "questions"] as const).map((key) => (
                <div key={key}>
                  <dt className="text-muted">{key[0]?.toUpperCase() + key.slice(1)}</dt>
                  <dd className="font-display text-xl font-semibold tabular-nums">{String(run.metrics[key] ?? 0)}</dd>
                </div>
              ))}
            </dl>
          </Link>
        ))}
      </div>
      <DataLabel text={manifest.label} />
    </div>
  );
}
