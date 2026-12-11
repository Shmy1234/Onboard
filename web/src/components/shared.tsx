import type { ReactNode } from "react";
import type { Evidence } from "../lib/types";

export const shortCommit = (commit: string): string => commit.slice(0, 8);

export function location(evidence: Evidence): string {
  const { path, line_start, line_end } = evidence;
  const range = line_end === line_start ? String(line_start) : `${line_start}-${line_end}`;
  return `${path}:${range}`;
}

export function Citation(props: {
  readonly evidence: Evidence;
  readonly index?: number;
  readonly active: boolean;
  readonly onOpen: (id: string) => void;
}) {
  const { evidence, index, active, onOpen } = props;
  const label = location(evidence);
  return (
    <button
      type="button"
      className="cite"
      aria-pressed={active}
      aria-controls={active ? "citation-panel" : undefined}
      aria-label={`Inspect citation ${label} at commit ${shortCommit(evidence.commit)}`}
      title={`Commit ${evidence.commit}`}
      onClick={() => {
        onOpen(evidence.id);
      }}
    >
      {index === undefined ? null : (
        <span className="cite-index" aria-hidden="true">
          {index}
        </span>
      )}
      <span>{label}</span>
      <span className="cite-commit" aria-hidden="true">
        {shortCommit(evidence.commit)}
      </span>
    </button>
  );
}

export function Badge(props: {
  readonly tone: "measured" | "neutral";
  readonly children: ReactNode;
}) {
  return <span className={`badge badge-${props.tone}`}>{props.children}</span>;
}

export function Loading(props: { readonly label: string }) {
  return (
    <div className="state loading" role="status" aria-busy="true" aria-live="polite">
      <h2>{props.label}</h2>
      <div className="skeleton" aria-hidden="true" />
      <div className="skeleton short" aria-hidden="true" />
    </div>
  );
}

export function ErrorState(props: { readonly message: string; readonly onRetry: () => void }) {
  return (
    <div className="state state-error" role="alert">
      <h2>Could not load data</h2>
      <p>{props.message}</p>
      <p className="muted">
        Generate it with <code>python -m onboard export-web</code> (see the README), then retry.
      </p>
      <button type="button" className="button" onClick={props.onRetry}>
        Retry
      </button>
    </div>
  );
}

export function EmptyState(props: { readonly title: string; readonly children: ReactNode }) {
  return (
    <div className="state">
      <h2>{props.title}</h2>
      <p className="muted">{props.children}</p>
    </div>
  );
}

export function Logo() {
  return (
    <svg className="brand-mark" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="32"
        height="32"
        rx="7"
        fill="var(--brand-subtle)"
        stroke="var(--border)"
      />
      <path d="M9 17h4l7-7h5m-12 7 7 7h5" fill="none" stroke="var(--brand)" strokeWidth="1.5" />
      <circle cx="9" cy="17" r="2" fill="var(--brand)" />
      <circle cx="25" cy="10" r="2" fill="var(--brand)" />
      <circle cx="25" cy="24" r="2" fill="var(--brand)" />
    </svg>
  );
}
