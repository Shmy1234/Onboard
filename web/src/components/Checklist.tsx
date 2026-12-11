import { useState } from "react";
import { useChecked } from "../lib/hooks";
import { SECTION_TITLES, type Brief, type Section, type Statement } from "../lib/types";
import { Citation, EmptyState } from "./shared";

const ORDER: readonly Section[] = ["setup", "rules", "architecture", "first_areas"];
const VERBS: Readonly<Record<Section, string>> = {
  setup: "Run",
  rules: "Agree to",
  architecture: "Skim",
  first_areas: "Consider",
};

function CopyButton(props: { readonly text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(props.text).then(() => {
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 1500);
    });
  };
  return (
    <button type="button" className="button ghost small" onClick={copy}>
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function Item(props: {
  readonly statement: Statement;
  readonly done: boolean;
  readonly brief: Brief;
  readonly selected: string | null;
  readonly onToggle: () => void;
  readonly onOpen: (id: string) => void;
}) {
  const { statement, done, brief, selected, onToggle, onOpen } = props;
  const id = statement.evidence_ids.join();
  return (
    <li className={done ? "check done" : "check"}>
      <input id={`c-${id}`} type="checkbox" checked={done} onChange={onToggle} />
      <label htmlFor={`c-${id}`}>
        <span className="verb">{VERBS[statement.section]}</span>{" "}
        <span className={statement.section === "setup" ? "mono" : undefined}>{statement.text}</span>
      </label>
      {statement.section === "setup" ? <CopyButton text={statement.text} /> : null}
      {statement.evidence_ids.flatMap((eid) => {
        const evidence = brief.evidence.find((e) => e.id === eid);
        return evidence
          ? [<Citation key={eid} evidence={evidence} active={selected === eid} onOpen={onOpen} />]
          : [];
      })}
    </li>
  );
}

export function Checklist(props: {
  readonly brief: Brief;
  readonly selected: string | null;
  readonly onOpen: (id: string) => void;
}) {
  const { brief, selected, onOpen } = props;
  const [checked, toggle] = useChecked(`${brief.repository}@${brief.commit}`);
  const total = brief.statements.length;
  const done = brief.statements.filter((s) => checked.has(s.evidence_ids.join())).length;
  if (total === 0) {
    return <EmptyState title="Nothing to check off">No evidence was extracted.</EmptyState>;
  }
  return (
    <section aria-labelledby="check-title" className="stack">
      <div>
        <h1 id="check-title">Onboarding checklist</h1>
        <p className="muted">
          Built from the cited evidence. Progress is saved in this browser for{" "}
          <code>{brief.commit.slice(0, 8)}</code>.
        </p>
        <div
          className="progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-label="Checklist progress"
        >
          <div className="progress-bar" style={{ width: `${String((done / total) * 100)}%` }} />
        </div>
        <p className="mono">
          {done} of {total} done
        </p>
      </div>
      {ORDER.map((section) => {
        const items = brief.statements.filter((s) => s.section === section);
        return items.length === 0 ? null : (
          <div key={section} className="card">
            <h2>{SECTION_TITLES[section]}</h2>
            <ul className="checks">
              {items.map((statement) => (
                <Item
                  key={statement.evidence_ids.join()}
                  statement={statement}
                  done={checked.has(statement.evidence_ids.join())}
                  brief={brief}
                  selected={selected}
                  onToggle={() => {
                    toggle(statement.evidence_ids.join());
                  }}
                  onOpen={onOpen}
                />
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
