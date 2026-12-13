import { Prose } from "@/components/shell/Prose";

export const metadata = { title: "Terms" };

export default function Terms() {
  return (
    <Prose title="Terms" intro="Onboard is a portfolio project, offered as is.">
      <section><h2>Use</h2><p>Use the site to explore the run library and your own saved runs. Do not try to get around the rate limits or the copilot cap.</p></section>
      <section><h2>Results</h2><p>The numbers come from two hand-written fixture repositories, and retrieval settings were tuned on the same questions. They are not a general benchmark.</p></section>
      <section><h2>Software</h2><p>The source is licensed under Apache 2.0. The desktop builds are unsigned.</p></section>
    </Prose>
  );
}
