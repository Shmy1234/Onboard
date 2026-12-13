import Link from "next/link";
import { notFound } from "next/navigation";
import { CitedAnswer } from "@/components/ai/CitedAnswer";
import { SaveButton } from "@/components/library/SaveButton";
import { DataLabel, Metric, PageHeader } from "@/components/ui/Page";
import { manifest } from "@/lib/manifest";
import type { RepositoryPayload } from "@/lib/types";
import { requireViewer } from "@/server/auth/session";
import { markOpened } from "@/server/library";
import { getRun } from "@/server/runs";

export default async function RepositoryRun({ params, searchParams }: { params: Promise<{ runId: string }>; searchParams: Promise<{ item?: string }> }) {
  const [{ runId }, { item }, viewer] = await Promise.all([params, searchParams, requireViewer()]);
  const run = await getRun<RepositoryPayload>(runId);
  if (!run || run.kind !== "repository") notFound();
  if (item) await markOpened(viewer, item);
  const { brief, excerpts, files } = run.payload;
  return (
    <div className="mx-auto max-w-6xl">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link className="hover:text-text" href="/app/repositories">Repositories</Link> / {run.repository}</nav>
      <PageHeader title={`${run.repository} onboarding brief`} description={<>Commit <span className="font-mono">{run.commit}</span>. Choose a number to see the lines it came from.</>} actions={<SaveButton runId={run.id} guest={viewer.isGuest} />} />
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Metric label="Files scanned" value={String(run.metrics.files)} />
        <Metric label="Evidence items" value={String(run.metrics.evidence)} />
        <Metric label="Statements" value={String(run.metrics.statements)} />
        <Metric label="Gold questions" value={String(run.metrics.questions)} />
      </div>
      <CitedAnswer statements={brief.statements} evidence={brief.evidence} excerpts={excerpts} grouped />
      <details className="mt-8 rounded-lg border border-divider bg-surface p-4">
        <summary className="cursor-pointer font-medium">Files in this repository ({files.length})</summary>
        <ul className="mt-3 grid gap-1 font-mono text-sm sm:grid-cols-2">{files.map((f) => <li key={f}>{f}</li>)}</ul>
      </details>
      <DataLabel text={manifest.label} />
    </div>
  );
}
