import { useMemo } from "react";
import { useChecked } from "../lib/hooks";
import {
  SECTION_TITLES,
  type Brief,
  type Evidence,
  type Section,
  type Statement,
} from "../lib/types";
import { sourceId } from "../lib/types";
import { Citation, EmptyState, shortSource } from "./shared";
import { CopyButton } from "./CopyButton";

const ORDER: readonly Section[] = ["setup", "rules", "architecture", "first_areas"];
const VERBS: Readonly<Record<Section, string>> = {
  setup: "Run",
  rules: "Agree to",
  architecture: "Skim",
  first_areas: "Consider",
};

function Item(props: {
  readonly statement: Statement;
  readonly done: boolean;
  readonly byId: ReadonlyMap<string, Evidence>;
  readonly selected: string | null;
  readonly onToggle: () => void;
  readonly onOpen: (id: string) => void;
}) {
  const { statement, done, byId, selected, onToggle, onOpen } = props;
  const id = statement.evidence_ids.join();
  return (
    <li className={done ? "check done" : "check"}>
      <input id={`c-${id}`} type="checkbox" checked={done} onChange={onToggle} />
      <label htmlFor={`c-${id}`}>
        <span className="verb">{VERBS[statement.section]}</span>{" "}
        <span className={statement.section === "setup" ? "mono" : undefined}>{statement.text}</span>
      </label>
      {statement.section === "setup" ? (
        <CopyButton
          text={statement.text}
          label="Copy"
          accessibleName={`Copy command ${statement.text}`}
        />
      ) : null}
      {statement.evidence_ids.flatMap((eid) => {
        const evidence = byId.get(eid);
        return evidence
          ? [<Citation key={eid} evidence={evidence} active={selected === eid} onOpen={onOpen} />]
          : [];
      })}
    </li>
  );
}

function ProgressHeader(props: {
  readonly source: string;
  readonly done: number;
  readonly total: number;
  readonly onReset: () => void;
}) {
  const { source, done, total, onReset } = props;
  const summary = `${String(done)} of ${String(total)} done`;
  return (
    <div className="view-heading">
      <h1 id="check-title">Onboarding checklist</h1>
      <p className="muted">
        Built from the cited evidence. Progress is saved in this browser for <code>{source}</code>.
      </p>
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={summary}
        aria-label="Checklist progress"
      >
        <div className="progress-bar" style={{ width: `${String((done / total) * 100)}%` }} />
      </div>
      <div className="progress-meta">
        <p className="mono" role="status" aria-live="polite">
          {summary}
        </p>
        <button
          type="button"
          className="button ghost small"
          disabled={done === 0}
          onClick={onReset}
        >
          Reset progress
        </button>
      </div>
    </div>
  );
}

export function Checklist(props: {
  readonly brief: Brief;
  readonly selected: string | null;
  readonly onOpen: (id: string) => void;
}) {
  const { brief, selected, onOpen } = props;
  const [checked, toggle, reset] = useChecked(`${brief.repository}@${sourceId(brief)}`);
  const byId = useMemo(() => new Map(brief.evidence.map((e) => [e.id, e])), [brief]);
  const total = brief.statements.length;
  const done = brief.statements.filter((s) => checked.has(s.evidence_ids.join())).length;
  if (total === 0) {
    return <EmptyState title="Nothing to check off">No evidence was extracted.</EmptyState>;
  }
  return (
    <section aria-labelledby="check-title" className="stack">
      <ProgressHeader source={shortSource(brief)} done={done} total={total} onReset={reset} />
      {ORDER.map((section) => {
        const items = brief.statements.filter((s) => s.section === section);
        return items.length === 0 ? null : (
          <section key={section} aria-labelledby={`check-section-${section}`} className="card">
            <h2 id={`check-section-${section}`}>{SECTION_TITLES[section]}</h2>
            <ul className="checks">
              {items.map((statement) => (
                <Item
                  key={statement.evidence_ids.join()}
                  statement={statement}
                  done={checked.has(statement.evidence_ids.join())}
                  byId={byId}
                  selected={selected}
                  onToggle={() => {
                    toggle(statement.evidence_ids.join());
                  }}
                  onOpen={onOpen}
                />
              ))}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
