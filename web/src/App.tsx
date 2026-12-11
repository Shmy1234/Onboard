import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { BriefView } from "./components/BriefView";
import { Ask } from "./components/Ask";
import { Checklist } from "./components/Checklist";
import { CitationPanel } from "./components/CitationPanel";
import { EvidenceBrowser } from "./components/EvidenceBrowser";
import { Evaluation } from "./components/Evaluation";
import { EmptyState, ErrorState, Loading, Logo, shortCommit } from "./components/shared";
import {
  TABS,
  adjacentTab,
  useIndex,
  useRepository,
  useRoute,
  useTheme,
  type Tab,
} from "./lib/hooks";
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
  const toggleSelected = useCallback((id: string) => {
    setSelected((prev) => (prev === id ? null : id));
  }, []);
  if (state.status === "loading") return <Loading label={`Loading ${summary.name}`} />;
  if (state.status === "error") return <ErrorState message={state.message} onRetry={retry} />;
  const { brief, excerpts } = state.value;
  const evidence = brief.evidence.find((e) => e.id === selected);
  const shared = { brief, selected, onOpen: toggleSelected };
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

type Navigate = ReturnType<typeof useRoute>[1];

export function Header(props: {
  readonly index: Index | null;
  readonly summary: RepositorySummary | undefined;
  readonly tab: Tab;
  readonly navigate: Navigate;
}) {
  const { index, summary, tab, navigate } = props;
  const [theme, toggleTheme] = useTheme();
  return (
    <header className="topbar">
      <div className="brand">
        <Logo />
        <strong>Onboard</strong>
      </div>
      {index && summary ? (
        <div className="picker">
          <label htmlFor="repo-picker" className="muted">
            Repository
          </label>
          <select
            id="repo-picker"
            value={summary.name}
            onChange={(event) => {
              navigate({ repo: event.target.value, tab, question: "" });
            }}
          >
            {index.repositories.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name} @ {shortCommit(r.commit)}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <button
        type="button"
        className="button ghost"
        aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        onClick={toggleTheme}
      >
        {theme === "dark" ? "Light mode" : "Dark mode"}
      </button>
    </header>
  );
}

export function Tabs(props: {
  readonly name: string;
  readonly tab: Tab;
  readonly navigate: Navigate;
}) {
  const { name, tab, navigate } = props;
  const linksRef = useRef<Partial<Record<Tab, HTMLAnchorElement | null>>>({});
  const onKeyDown = (current: Tab, event: KeyboardEvent<HTMLAnchorElement>) => {
    const next = adjacentTab(current, event.key);
    if (!next) return;
    event.preventDefault();
    navigate({ repo: name, tab: next, question: "" });
    linksRef.current[next]?.focus();
  };
  return (
    <nav className="tabs" aria-label="Views">
      {TABS.map((t) => (
        <a
          key={t}
          ref={(node) => {
            linksRef.current[t] = node;
          }}
          href={`#/${encodeURIComponent(name)}/${t}`}
          aria-current={tab === t ? "page" : undefined}
          onKeyDown={(event) => {
            onKeyDown(t, event);
          }}
        >
          {TAB_TITLES[t]}
        </a>
      ))}
    </nav>
  );
}

function Body(props: {
  readonly loaded: ReturnType<typeof useIndex>[0];
  readonly retry: () => void;
  readonly summary: RepositorySummary | undefined;
  readonly route: ReturnType<typeof useRoute>[0];
  readonly navigate: Navigate;
}) {
  const { loaded, retry, summary, route, navigate } = props;
  if (loaded.status === "loading") return <Loading label="Loading repositories" />;
  if (loaded.status === "error") return <ErrorState message={loaded.message} onRetry={retry} />;
  if (!summary) {
    return <EmptyState title="No repositories">Run the export command to add some.</EmptyState>;
  }
  return (
    <Workspace
      key={summary.name}
      index={loaded.value}
      summary={summary}
      tab={route.tab}
      question={route.question}
      onAsk={(question) => {
        navigate({ repo: summary.name, tab: "ask", question });
      }}
    />
  );
}

export function App() {
  const [route, navigate] = useRoute();
  const [loaded, retry] = useIndex();
  const index = loaded.status === "ready" ? loaded.value : null;
  const summary = index?.repositories.find((r) => r.name === route.repo) ?? index?.repositories[0];
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header index={index} summary={summary} tab={route.tab} navigate={navigate} />
      {summary ? <Tabs name={summary.name} tab={route.tab} navigate={navigate} /> : null}
      <main id="main" tabIndex={-1}>
        <Body loaded={loaded} retry={retry} summary={summary} route={route} navigate={navigate} />
      </main>
    </>
  );
}
