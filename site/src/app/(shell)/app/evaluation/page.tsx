import Link from "next/link";
import { DataLabel, PageHeader } from "@/components/ui/Page";
import { manifest, pct } from "@/lib/manifest";
import type { Mode } from "@/lib/types";
import { MODE_TITLES } from "@/lib/types";
import { listRuns } from "@/server/runs";

export const metadata = { title: "Evaluation" };

export default async function Evaluation() {
  const runs = await listRuns("evaluation");
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Evaluation" description="Precision and recall of cited evidence against hand-labelled gold answers, plus whether the engine abstains when it should." />
      <div className="overflow-x-auto rounded-lg border border-divider">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Evaluation runs</caption>
          <thead className="bg-surface text-muted">
            <tr><th scope="col" className="px-4 py-3 font-medium">Repository</th><th scope="col" className="px-4 py-3 font-medium">Mode</th><th scope="col" className="px-4 py-3 text-right font-medium">Precision</th><th scope="col" className="px-4 py-3 text-right font-medium">Recall</th><th scope="col" className="px-4 py-3 text-right font-medium">Abstention accuracy</th><th scope="col" className="px-4 py-3 text-right font-medium">Questions</th></tr>
          </thead>
          <tbody className="divide-y divide-divider">
            {runs.map((run) => (
              <tr key={run.id}>
                <th scope="row" className="px-4 py-3 font-mono font-normal"><Link className="text-accent underline underline-offset-4" href={`/app/evaluation/${run.id}`}>{run.repository}<span className="sr-only">, {MODE_TITLES[run.settings.mode as Mode]}</span></Link></th>
                <td className="px-4 py-3">{MODE_TITLES[run.settings.mode as Mode]}</td>
                <td className="px-4 py-3 text-right tabular-nums">{pct(run.metrics.precision)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{pct(run.metrics.recall)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{pct(run.metrics.abstention_accuracy)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{Number(run.metrics.answerable) + Number(run.metrics.unanswerable)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="mt-6 space-y-2 text-sm text-muted">
        <h2 className="font-display text-lg font-semibold text-foreground">How to compare runs</h2>
        <p>Compare the two rows for the same repository. Recall measures how much of the expected evidence the answer found. Precision measures how much of the cited evidence matched the expected lines.</p>
        <p>Abstention accuracy counts questions without an answer where the engine correctly stayed silent. Open a repository link to inspect the run.</p>
      </section>
      <DataLabel text={manifest.label} />
    </div>
  );
}
