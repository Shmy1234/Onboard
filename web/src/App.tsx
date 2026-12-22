import { useCallback, useMemo, useRef, useState } from "react";
import { BriefView } from "./components/BriefView";
import { Ask } from "./components/Ask";
import { Checklist } from "./components/Checklist";
import { CitationPanel } from "./components/CitationPanel";
import { EvidenceBrowser } from "./components/EvidenceBrowser";
import { RepositoryFiles } from "./components/RepositoryFiles";
import { Evaluation } from "./components/Evaluation";
import { EmptyState, ErrorState, Loading } from "./components/shared";
import { Header, Tabs } from "./components/WorkspaceChrome";
import { ImportRepository } from "./components/ImportRepository";
import { useIndex, useRepository, useRoute, type Tab } from "./lib/hooks";
import { createRetriever } from "./lib/retrieval";
import { sourceId } from "./lib/types";
import type { Evidence, Excerpt, Index, RepositoryData, RepositorySummary } from "./lib/types";

export { Header, Tabs } from "./components/WorkspaceChrome";

function SourceDock(props: {
  readonly evidence: Evidence | undefined;
  readonly excerpt: Excerpt | undefined;
  readonly onClose: () => void;
}) {
  return (
    <div className="source-dock">
      <CitationPanel {...props} />
      {props.evidence ? null : (
        <aside className="source-idle" aria-label="Source excerpt">
          <h2>Source excerpt</h2>
          <p className="muted">Select an indexed file or a citation to read the source lines.</p>
        </aside>
      )}
    </div>
  );
}

function Workspace(props: {
  readonly index: Index;
  readonly summary: RepositorySummary;
  readonly tab: Tab;
  readonly question: string;
  readonly onAsk: (question: string) => void;
  readonly preloaded?: RepositoryData | undefined;
}) {
  const { index, summary, tab, question, onAsk, preloaded } = props;
  const [state, retry] = useRepository(summary.name, preloaded);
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
  const { brief, excerpts, reference_answers } = state.value;
  const evidence = brief.evidence.find((e) => e.id === selected);
  const shared = { brief, selected, onOpen: toggleSelected };
  return (
    <div className="layout">
      <RepositoryFiles
        name={summary.name}
        evidence={brief.evidence}
        selected={selected}
        onOpen={toggleSelected}
      />
      <div className="content">
        {tab === "ask" ? (
          <Ask
            local={Boolean(preloaded)}
            summary={summary}
            excerpts={excerpts}
            referenceAnswers={reference_answers}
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
      <SourceDock
        evidence={evidence}
        excerpt={selected ? excerpts[selected] : undefined}
        onClose={close}
      />
    </div>
  );
}

type Navigate = ReturnType<typeof useRoute>[1];

function Body(props: {
  readonly loaded: ReturnType<typeof useIndex>[0];
  readonly retry: () => void;
  readonly summary: RepositorySummary | undefined;
  readonly route: ReturnType<typeof useRoute>[0];
  readonly navigate: Navigate;
  readonly index: Index | null;
  readonly imported: Readonly<Record<string, RepositoryData>>;
}) {
  const { loaded, retry, summary, route, navigate, index, imported } = props;
  if (loaded.status === "loading") return <Loading label="Loading repositories" />;
  if (loaded.status === "error") return <ErrorState message={loaded.message} onRetry={retry} />;
  if (!summary) {
    return <EmptyState title="No repositories">Run the export command to add some.</EmptyState>;
  }
  return (
    <Workspace
      key={JSON.stringify([summary.name, sourceId(summary)])}
      index={index ?? loaded.value}
      summary={summary}
      preloaded={imported[summary.name]}
      tab={route.tab}
      question={route.question}
      onAsk={(question) => {
        navigate({ repo: summary.name, tab: "ask", question });
      }}
    />
  );
}

function useImports() {
  const [imported, setImported] = useState<Record<string, RepositoryData>>({});
  const [localSummaries, setLocalSummaries] = useState<RepositorySummary[]>([]);
  function addRepository(result: { name: string; data: RepositoryData }, base: Index) {
    const taken = new Set(base.repositories.map((r) => r.name));
    const name = taken.has(result.name) ? `${result.name} (local)` : result.name;
    const { brief } = result.data;
    const retriever = createRetriever(base.retrieval);
    const answers = [
      "How do I install and set up the project?",
      "What are the contribution rules?",
      "Where is the source code?",
      "Which TODO markers can I work on?",
    ]
      .map((question) => retriever.answer(question, brief))
      .filter((answer) => answer.statements.length > 0);
    setImported((prev) => ({
      ...prev,
      [name]: { ...result.data, reference_answers: answers },
    }));
    setLocalSummaries((prev) => [
      ...prev.filter((r) => r.name !== name),
      {
        name,
        snapshot: sourceId(brief),
        evidence: brief.evidence.length,
        questions: answers.map((answer) => answer.question),
      },
    ]);
    return name;
  }
  return { imported, localSummaries, addRepository };
}

export function App() {
  const [route, navigate] = useRoute();
  const mainRef = useRef<HTMLElement>(null);
  const [loaded, retry] = useIndex();
  const { imported, localSummaries, addRepository } = useImports();
  const base = loaded.status === "ready" ? loaded.value : null;
  const index = base ? { ...base, repositories: [...base.repositories, ...localSummaries] } : null;
  const summary = index?.repositories.find((r) => r.name === route.repo) ?? index?.repositories[0];
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
      >
        Skip to content
      </a>
      <Header index={index} summary={summary} tab={route.tab} navigate={navigate} />
      <div className="desk">
        {summary ? <Tabs name={summary.name} tab={route.tab} navigate={navigate} /> : null}
        <main id="main" ref={mainRef} tabIndex={-1}>
          {route.repo && summary && route.repo !== summary.name ? (
            <p className="route-notice" role="status">
              Repository <code>{route.repo}</code> is outside the index. Showing{" "}
              <code>{summary.name}</code>.
            </p>
          ) : null}
          <ImportRepository
            onImported={(result) => {
              if (!base) return;
              const name = addRepository(result, base);
              navigate({ repo: name, tab: "brief", question: "" });
            }}
          />
          <Body
            loaded={loaded}
            retry={retry}
            summary={summary}
            route={route}
            navigate={navigate}
            index={index}
            imported={imported}
          />
        </main>
      </div>
    </>
  );
}
