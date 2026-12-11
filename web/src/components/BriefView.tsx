import { useMemo } from "react";
import { SECTION_TITLES, type Brief, type Section } from "../lib/types";
import { Citation, EmptyState } from "./shared";

const ORDER: readonly Section[] = ["setup", "rules", "architecture", "first_areas"];

export function BriefView(props: {
  readonly brief: Brief;
  readonly selected: string | null;
  readonly onOpen: (id: string) => void;
}) {
  const { brief, selected, onOpen } = props;
  const byId = useMemo(() => new Map(brief.evidence.map((e) => [e.id, e])), [brief]);
  if (brief.statements.length === 0) {
    return <EmptyState title="Empty brief">No evidence was extracted for this commit.</EmptyState>;
  }
  return (
    <section aria-labelledby="brief-title" className="stack">
      <div className="view-heading">
        <h1 id="brief-title">Onboarding brief</h1>
        <p className="muted">
          {brief.statements.length} statements, every one citing evidence. Select a citation to see
          the source lines.
        </p>
      </div>
      {ORDER.map((section) => {
        const items = brief.statements.filter((s) => s.section === section);
        return (
          <section key={section} aria-labelledby={`brief-${section}`} className="card">
            <h2 id={`brief-${section}`}>
              {SECTION_TITLES[section]} <span className="count mono">{items.length}</span>
            </h2>
            {items.length === 0 ? (
              <p className="muted">No evidence for this section.</p>
            ) : (
              <ul className="plain">
                {items.map((s) => (
                  <li key={s.evidence_ids.join()} className="row">
                    <span className={section === "setup" ? "mono row-text" : "row-text"}>
                      {s.text}
                    </span>
                    <span className="cites">
                      {s.evidence_ids.flatMap((id) => {
                        const evidence = byId.get(id);
                        return evidence
                          ? [
                              <Citation
                                key={id}
                                evidence={evidence}
                                active={selected === id}
                                onOpen={onOpen}
                              />,
                            ]
                          : [];
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </section>
  );
}
