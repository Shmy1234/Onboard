import { useRef, type KeyboardEvent } from "react";
import { adjacentTab, TABS, useTheme, type Tab, type useRoute } from "../lib/hooks";
import type { Index, RepositorySummary } from "../lib/types";
import { Logo, shortCommit } from "./shared";

type Navigate = ReturnType<typeof useRoute>[1];

const VIEWS = {
  ask: { title: "Ask", path: "M3 4h14v10H9l-4 3v-3H3z M6 8h8m-8 3h5" },
  checklist: {
    title: "Checklist",
    path: "m3 6 1.5 1.5L7 5m3 1h7m-14 5 1.5 1.5L7 10m3 1h7m-14 5 1.5 1.5L7 15m3 1h7",
  },
  brief: { title: "Brief", path: "M5 3h7l3 3v11H5z m7 0v4h3M8 10h4m-4 3h4" },
  evidence: {
    title: "Evidence",
    path: "m8 12 4-4m-6 1 3-3a3 3 0 0 1 4 4l-1 1m2 0-3 3a3 3 0 0 1-4-4l1-1",
  },
  evaluation: { title: "Evaluation", path: "M4 4v12h13M8 12V9m4 3V6m4 6V8" },
} satisfies Record<Tab, { title: string; path: string }>;

function RepositoryPicker(props: {
  readonly repositories: readonly RepositorySummary[];
  readonly summary: RepositorySummary;
  readonly onPick: (repo: string) => void;
}) {
  return (
    <div className="picker">
      <label htmlFor="repo-picker" className="muted">
        Repository
      </label>
      <select
        id="repo-picker"
        value={props.summary.name}
        title={props.summary.commit}
        onChange={(event) => {
          props.onPick(event.target.value);
        }}
      >
        {props.repositories.map((repo) => (
          <option key={repo.name} value={repo.name}>
            {repo.name} @ {shortCommit(repo.commit)}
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
  const [theme, toggleTheme] = useTheme();
  return (
    <header className="topbar">
      <div className="brand">
        <Logo />
        <strong>Onboard</strong>
      </div>
      {index && summary ? (
        <RepositoryPicker
          repositories={index.repositories}
          summary={summary}
          onPick={(repo) => {
            navigate({ repo, tab, question: "" });
          }}
        />
      ) : null}
      <div className="topbar-actions">
        {summary ? <span className="local-index">Local index</span> : null}
        <button
          type="button"
          className="button ghost theme-button"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={toggleTheme}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            {theme === "dark" ? (
              <>
                <circle cx="10" cy="10" r="3.5" />
                <path d="M10 1v3m0 12v3M1 10h3m12 0h3M4 4l2 2m8 8 2 2m0-12-2 2m-8 8-2 2" />
              </>
            ) : (
              <path d="M16.7 12A7 7 0 0 1 8 3.3 7 7 0 1 0 16.7 12Z" />
            )}
          </svg>
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </div>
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
          onKeyDown={(event) => {
            onKeyDown(view, event);
          }}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={VIEWS[view].path} />
          </svg>
          {VIEWS[view].title}
        </a>
      ))}
    </nav>
  );
}
