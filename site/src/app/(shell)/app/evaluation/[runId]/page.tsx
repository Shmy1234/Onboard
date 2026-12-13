import Link from "next/link";
import { notFound } from "next/navigation";
import { SaveButton } from "@/components/library/SaveButton";
import { DataLabel, Metric, PageHeader } from "@/components/ui/Page";
import { manifest, pct } from "@/lib/manifest";
import type { EvaluationPayload, Mode, Section } from "@/lib/types";
import { MODE_TITLES, SECTION_TITLES } from "@/lib/types";
import { requireViewer } from "@/server/auth/session";
import { markOpened } from "@/server/library";
import { getRun } from "@/server/runs";

export default async function EvaluationRun({ params, searchParams }: { params: Promise<{ runId: string }>; searchParams: Promise<{ item?: string }> }) {
  const [{ runId }, { item }, viewer] = await Promise.all([params, searchParams, requireViewer()]);
  const run = await getRun<EvaluationPayload>(runId);
  if (!run || run.kind !== "evaluation") notFound();
  if (item) await markOpened(viewer, item);
  const mode = run.settings.mode as Mode;
  const rows = manifest.runs
    .filter((r) => r.kind === "answer" && r.repository === run.repository && r.settings.mode === mode)
    .sort((a, b) => Number(a.settings.question_index) - Number(b.settings.question_index));
  const other = runId.replace(new RegExp(`-${mode}$`), `-${mode === "intent" ? "lexical" : "intent"}`);
  return (
    <div className="mx-auto max-w-6xl">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link className="hover:text-text" href="/app/evaluation">Evaluation</Link> / {run.repository}</nav>
      <PageHeader
        title={`${run.repository}, ${MODE_TITLES[mode].toLowerCase()}`}
        description={<>Commit <span className="font-mono">{run.commit}</span>. {String(run.metrics.answerable)} answerable and {String(run.metrics.unanswerable)} unanswerable questions.</>}
        actions={<><Link href={`/app/evaluation/${other}`} className="inline-flex min-h-11 items-center rounded-md border border-divider px-4 text-sm font-medium hover:border-accent">Switch mode</Link><SaveButton runId={run.id} guest={viewer.isGuest} /></>}
      />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Metric label="Precision" value={pct(run.metrics.precision)} />
        <Metric label="Recall" value={pct(run.metrics.recall)} />
        <Metric label="Abstention accuracy" value={pct(run.metrics.abstention_accuracy)} />
      </div>
      <h2 className="mb-3 font-display text-lg font-semibold">Per question</h2>
      <div className="overflow-x-auto rounded-lg border border-divider">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Per-question results</caption>
          <thead className="bg-surface text-muted">
            <tr><th scope="col" className="px-4 py-3 font-medium">Question</th><th scope="col" className="px-4 py-3 text-right font-medium">Precision</th><th scope="col" className="px-4 py-3 text-right font-medium">Recall</th><th scope="col" className="px-4 py-3 text-right font-medium">Result</th></tr>
          </thead>
          <tbody className="divide-y divide-divider">
            {rows.map((r) => {
              const abstainCase = "correct_abstention" in r.metrics;
              return (
                <tr key={r.id}>
                  <th scope="row" className="px-4 py-3 font-normal"><Link className="text-accent underline underline-offset-4" href={`/app/ask-the-repo/${r.id}`}>{r.title}</Link></th>
                  <td className="px-4 py-3 text-right tabular-nums">{abstainCase ? "n/a" : pct(r.metrics.precision)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{abstainCase ? "n/a" : pct(r.metrics.recall)}</td>
                  <td className="px-4 py-3 text-right">{abstainCase ? (r.metrics.correct_abstention ? "Correctly abstained" : "Answered, should abstain") : r.metrics.abstained ? "Abstained" : "Answered"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {run.payload.brief ? (
        <>
          <h2 className="mb-3 mt-8 font-display text-lg font-semibold">Brief sections</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(run.payload.brief).map(([section, m]) => (
              <Metric key={section} label={SECTION_TITLES[section as Section] ?? section} value={`${pct(m.recall)} recall`} note={`${pct(m.precision)} precision`} />
            ))}
          </div>
        </>
      ) : null}
      <DataLabel text={manifest.label} />
    </div>
  );
}
