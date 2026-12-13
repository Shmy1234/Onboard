import { Prose } from "@/components/shell/Prose";

export const metadata = { title: "How the AI works" };

export default function AiPage() {
  return (
    <Prose title="How the copilot works" intro="The copilot rewrites ranked evidence into a short answer. It never answers from memory.">
      <section><h2>What it sees</h2><ul><li>Your question and the repository you chose, sample_repo or notes_repo.</li><li>Up to five evidence lines that Onboard&apos;s deterministic retriever ranked for that question, each with its path and line.</li><li>Nothing else: not your library, not other users, not your local files.</li></ul></section>
      <section><h2>Its limits</h2><ul><li>If the retriever finds no evidence above its threshold, the copilot abstains without calling the model.</li><li>Every claim must cite one of the numbered lines. Check the citation before you rely on it.</li><li>20 questions a day per account, and 50 a day shared by the guest account.</li><li>When no model key is configured, the copilot lists the cited lines without rewriting them.</li></ul></section>
      <section><h2>The data</h2><p>The repositories are small hand-written fixtures in the Onboard source tree. Their answers and scores are pre-computed by the Python engine and labelled as measured on fixtures.</p></section>
    </Prose>
  );
}
