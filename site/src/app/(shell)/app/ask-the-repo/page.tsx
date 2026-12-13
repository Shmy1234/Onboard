import { AskTheRepo, type RepoData } from "@/components/ai/AskTheRepo";
import { DesktopBridge } from "@/components/ai/DesktopBridge";
import { requireViewer } from "@/server/auth/session";
import { DataLabel, PageHeader } from "@/components/ui/Page";
import { manifest } from "@/lib/manifest";
import type { Mode, RepositoryPayload } from "@/lib/types";
import { getRun, listRuns } from "@/server/runs";

export const metadata = { title: "Ask the repo" };

export default async function AskTheRepoPage() {
  const viewer = await requireViewer();
  const repoRuns = await listRuns("repository");
  const repos: RepoData[] = [];
  for (const summary of repoRuns) {
    const run = await getRun<RepositoryPayload>(summary.id);
    if (!run) continue;
    const answers = manifest.runs.filter((r) => r.kind === "answer" && r.repository === run.repository);
    const gold = run.payload.questions.map((question, index) => {
      const pick = (mode: Mode) => answers.find((a) => a.settings.mode === mode && Number(a.settings.question_index) === index + 1)?.id ?? "";
      return { question, runs: { intent: pick("intent"), lexical: pick("lexical") } };
    });
    repos.push({ name: run.repository, brief: run.payload.brief, excerpts: run.payload.excerpts, gold });
  }
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Ask the repo" description="Every answer cites a file and line. When no evidence clears the threshold, the engine abstains instead of guessing." />
      <DesktopBridge guest={viewer.isGuest} />
      <AskTheRepo repos={repos} config={manifest.retrieval} />
      <DataLabel text={manifest.label} />
    </div>
  );
}
