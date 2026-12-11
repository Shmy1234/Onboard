import { useCallback, useMemo, useState } from "react";
import { BriefView } from "./components/BriefView";
import { Ask } from "./components/Ask";
import { Checklist } from "./components/Checklist";
import { CitationPanel } from "./components/CitationPanel";
import { EvidenceBrowser } from "./components/EvidenceBrowser";
import { Evaluation } from "./components/Evaluation";
import { EmptyState, ErrorState, Loading, Logo, shortCommit } from "./components/shared";
import { TABS, useIndex, useRepository, useRoute, useTheme, type Tab } from "./lib/hooks";
import { createRetriever } from "./lib/retrieval";
import type { Index, RepositorySummary } from "./lib/types";

const TAB_TITLES: Readonly<Record<Tab, string>> = {
  ask: "Ask",
  checklist: "Checklist",
  brief: "Brief",
  evidence: "Evidence",
  evaluation: "Evaluation",
};

function Workspace(props: {
  readonly index: Index;
  readonly summary: RepositorySummary;
  readonly tab: Tab;
  readonly question: string;
  readonly onAsk: (question: string) => void;
}) {
  const { index, summary, tab, question, onAsk } = props;
  const [state, retry] = useRepository(summary.name);
  const [selected, setSelected] = useState<string | null>(null);
  const retriever = useMemo(() => createRetriever(index.retrieval), [index.retrieval]);
  const close = useCallback(() => {
    setSelected(null);
  }, []);
  if (state.status === "loading") return <Loading label={`Loading ${summary.name}`} />;
  if (state.status === "error") return <ErrorState message={state.message} onRetry={retry} />;
  const { brief, excerpts } = state.value;
  const evidence = brief.evidence.find((e) => e.id === selected);
  const shared = { brief, selected, onOpen: setSelected };
  return (
    <div className={evidence ? "layout with-panel" : "layout"}>
      <div className="content">
        {tab === "ask" ? (
          <Ask
            key={summary.name + question}
            summary={summary}
            retriever={retriever}
            question={question}
            onAsk={onAsk}
            {...shared}
          />
        ) : null}
        {tab === "checklist" ? <Checklist {...shared} /> : null}
        {tab === "brief" ? <BriefView {...shared} /> : null}
        {tab === "evidence" ? <EvidenceBrowser {...shared} /> : null}
        {tab === "evaluation" ? <Evaluation evaluation={index.evaluation} /> : null}
      </div>
      <CitationPanel
        evidence={evidence}
        excerpt={selected ? excerpts[selected] : undefined}
        onClose={close}
      />
    </div>
  );
}

export function App() {
  const [route, navigate] = useRoute();
  const [theme, toggleTheme] = useTheme();
  const [loaded, retry] = useIndex();
  const index = loaded.status === "ready" ? loaded.value : null;
  const summary = index?.repositories.find((r) => r.name === route.repo) ?? index?.repositories[0];
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="brand">
          <Logo />
          <strong>Onboard</strong>
        </div>
        {index && summary ? (
          <label className="picker">
            <span className="muted">Repository</span>
            <select
              value={summary.name}
              onChange={(event) => {
                navigate({ repo: event.target.value, tab: route.tab, question: "" });
              }}
            >
              {index.repositories.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name} @ {shortCommit(r.commit)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <button type="button" className="button ghost" onClick={toggleTheme}>
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </header>
      {summary ? (
        <nav className="tabs" aria-label="Views">
          {TABS.map((t) => (
            <a
              key={t}
              href={`#/${encodeURIComponent(summary.name)}/${t}`}
              aria-current={route.tab === t ? "page" : undefined}
            >
              {TAB_TITLES[t]}
            </a>
          ))}
        </nav>
      ) : null}
      <main id="main" tabIndex={-1}>
        {loaded.status === "loading" ? <Loading label="Loading repositories" /> : null}
        {loaded.status === "error" ? <ErrorState message={loaded.message} onRetry={retry} /> : null}
        {index && !summary ? (
          <EmptyState title="No repositories">Run the export command to add some.</EmptyState>
        ) : null}
        {index && summary ? (
          <Workspace
            key={summary.name}
            index={index}
            summary={summary}
            tab={route.tab}
            question={route.question}
            onAsk={(question) => {
              navigate({ repo: summary.name, tab: "ask", question });
            }}
          />
        ) : null}
      </main>
    </>
  );
}
