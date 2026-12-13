import Link from "next/link";
import { notFound } from "next/navigation";
import { CitedAnswer } from "@/components/ai/CitedAnswer";
import { SaveButton } from "@/components/library/SaveButton";
import { DataLabel, Metric, PageHeader } from "@/components/ui/Page";
import { parseLocalAnswer } from "@/lib/local-run";
import { manifest, pct } from "@/lib/manifest";
import type { AnswerPayload, Mode, RepositoryPayload } from "@/lib/types";
import { MODE_TITLES } from "@/lib/types";
import { requireViewer } from "@/server/auth/session";
import { markOpened, ownedItem } from "@/server/library";
import { getRun } from "@/server/runs";

type Props = { params: Promise<{ runId: string }>; searchParams: Promise<{ item?: string }> };

const crumb = (label: string) => (
  <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link className="hover:text-text" href="/app/ask-the-repo">Ask the repo</Link> / {label}</nav>
);

export default async function AnswerRun({ params, searchParams }: Props) {
  const [{ runId }, { item }, viewer] = await Promise.all([params, searchParams, requireViewer()]);
  if (runId.startsWith("item-")) return <DesktopAnswer itemId={runId.slice(5)} />;
  const run = await getRun<AnswerPayload>(runId);
  if (!run || run.kind !== "answer") notFound();
  if (item) await markOpened(viewer, item);
  const repo = await getRun<RepositoryPayload>(`repo-${run.repository}`);
  const mode = run.settings.mode as Mode;
  const other: Mode = mode === "intent" ? "lexical" : "intent";
  const otherId = runId.replace(new RegExp(`-${mode}$`), `-${other}`);
  const { payload, metrics } = run;
  const abstainCorrect = "correct_abstention" in metrics;
  return (
    <div className="mx-auto max-w-6xl">
      {crumb(run.repository)}
      <PageHeader
        title={payload.question}
        description={<>{MODE_TITLES[mode]} retrieval over <span className="font-mono">{run.repository}</span> at commit <span className="font-mono">{run.commit}</span>.</>}
        actions={
          <>
            <Link href={`/app/ask-the-repo/${otherId}`} className="inline-flex min-h-11 items-center rounded-md border border-divider px-4 text-sm font-medium hover:border-accent">Compare with {MODE_TITLES[other].toLowerCase()}</Link>
            <SaveButton runId={run.id} guest={viewer.isGuest} />
          </>
        }
      />
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {abstainCorrect ? (
          <Metric label="Expected" value="Abstain" note="No gold evidence exists for this question." />
        ) : (
          <>
            <Metric label="Precision" value={pct(metrics.precision)} />
            <Metric label="Recall" value={pct(metrics.recall)} />
          </>
        )}
        <Metric label="Citations" value={String(metrics.citations ?? payload.cited.length)} />
        <Metric label="Result" value={metrics.abstained ? "Abstained" : "Answered"} note={abstainCorrect ? (metrics.correct_abstention ? "Correct abstention" : "Should have abstained") : undefined} />
      </div>
      <CitedAnswer statements={payload.statements} evidence={payload.cited} excerpts={repo?.payload.excerpts ?? {}} />
      <details className="mt-8 rounded-lg border border-divider bg-surface p-4 text-sm">
        <summary className="cursor-pointer font-medium">Expected and predicted evidence</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div><h3 className="font-medium">Expected</h3><ul className="mt-1 font-mono text-xs">{payload.expected.length ? payload.expected.map((id) => <li key={id}>{id}</li>) : <li>none</li>}</ul></div>
          <div><h3 className="font-medium">Predicted</h3><ul className="mt-1 font-mono text-xs">{payload.predicted.length ? payload.predicted.map((id) => <li key={id}>{id}</li>) : <li>none</li>}</ul></div>
        </div>
      </details>
      <DataLabel text={manifest.label} />
    </div>
  );
}

async function DesktopAnswer({ itemId }: { itemId: string }) {
  const viewer = await requireViewer();
  const row = await ownedItem(viewer, itemId);
  const answer = row ? parseLocalAnswer(row.data) : null;
  if (!row || !answer) notFound();
  await markOpened(viewer, itemId);
  return (
    <div className="mx-auto max-w-6xl">
      {crumb("Desktop run")}
      <PageHeader title={answer.question} description={<>Pushed from the desktop app. <span className="font-mono">{answer.repository}</span> at commit <span className="font-mono">{answer.commit}</span>.</>} />
      <CitedAnswer statements={answer.statements} evidence={answer.cited_evidence} excerpts={{}} />
      <p className="mt-8 border-t border-divider pt-4 text-xs text-muted">This answer was computed on your machine; only the statements and cited lines were uploaded.</p>
    </div>
  );
}
