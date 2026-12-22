import { useRef, type KeyboardEvent } from "react";
import { adjacentTab, TABS, type Tab, type useRoute } from "../lib/hooks";
import type { Index, RepositorySummary } from "../lib/types";
import { sourceId } from "../lib/types";
import { shortSource } from "./shared";

type Navigate = ReturnType<typeof useRoute>[1];

const VIEWS = {
  ask: "Ask",
  checklist: "Checklist",
  brief: "Brief",
  evidence: "Evidence",
  evaluation: "Evaluation",
} satisfies Record<Tab, string>;

function RepositoryPicker(props: {
  readonly repositories: readonly RepositorySummary[];
  readonly summary: RepositorySummary;
  readonly onPick: (repo: string) => void;
}) {
  return (
    <div className="picker">
      <label htmlFor="repo-picker" className="eyebrow">
        Repository
      </label>
      <select
        id="repo-picker"
        value={props.summary.name}
        onChange={(event) => props.onPick(event.target.value)}
      >
        {props.repositories.map((repo) => (
          <option key={repo.name} value={repo.name}>
            {repo.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Header(props: {
  readonly index: Index | null;
  readonly summary: RepositorySummary | undefined;
  readonly tab: Tab;
  readonly navigate: Navigate;
}) {
  const { index, summary, tab, navigate } = props;
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          &gt;_
        </span>
        <strong>Onboard</strong>
      </div>
      <span className="topbar-label">Repository field manual</span>
      {index && summary ? (
        <div className="topbar-actions">
          <RepositoryPicker
            repositories={index.repositories}
            summary={summary}
            onPick={(repo) => navigate({ repo, tab, question: "" })}
          />
          <span className="revision" title={sourceId(summary)}>
            {summary.snapshot ? null : <span className="eyebrow">Revision</span>}{" "}
            {shortSource(summary)}
          </span>
        </div>
      ) : null}
    </header>
  );
}

export function Tabs(props: {
  readonly name: string;
  readonly tab: Tab;
  readonly navigate: Navigate;
}) {
  const { name, tab, navigate } = props;
  const links = useRef<Partial<Record<Tab, HTMLAnchorElement | null>>>({});
  const onKeyDown = (current: Tab, event: KeyboardEvent<HTMLAnchorElement>) => {
    const next = adjacentTab(current, event.key);
    if (!next) return;
    event.preventDefault();
    navigate({ repo: name, tab: next, question: "" });
    links.current[next]?.focus();
  };
  return (
    <nav className="tabs" aria-label="Views">
      {TABS.map((view) => (
        <a
          key={view}
          ref={(node) => {
            links.current[view] = node;
          }}
          href={`#/${encodeURIComponent(name)}/${view}`}
          aria-current={tab === view ? "page" : undefined}
          onKeyDown={(event) => onKeyDown(view, event)}
        >
          {VIEWS[view]}
        </a>
      ))}
    </nav>
  );
}
