import { useEffect, useRef } from "react";
import { KIND_TITLES, type Evidence, type Excerpt } from "../lib/types";
import { location, shortCommit } from "./shared";

function ExcerptView(props: {
  readonly excerpt: Excerpt | undefined;
  readonly evidence: Evidence;
}) {
  const { excerpt, evidence } = props;
  return excerpt ? (
    <pre className="excerpt" aria-label={`Excerpt of ${excerpt.path}`}>
      {excerpt.lines.map((line, offset) => {
        const number = excerpt.start + offset;
        const hit = number >= evidence.line_start && number <= evidence.line_end;
        return (
          <div key={number} className={hit ? "line hit" : "line"}>
            <span className="gutter">{number}</span>
            <code>{line || " "}</code>
          </div>
        );
      })}
    </pre>
  ) : (
    <p className="muted">No excerpt stored for this record.</p>
  );
}

export function CitationPanel(props: {
  readonly evidence: Evidence | undefined;
  readonly excerpt: Excerpt | undefined;
  readonly onClose: () => void;
}) {
  const { evidence, excerpt, onClose } = props;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!evidence) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [evidence, onClose]);
  if (!evidence) return null;
  return (
    <aside className="panel" aria-label="Cited evidence">
      <header className="panel-head">
        <div>
          <p className="eyebrow">Cited evidence</p>
          <h2 className="mono">{location(evidence)}</h2>
        </div>
        <button ref={closeRef} type="button" className="button ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <dl className="facts">
        <dt>Kind</dt>
        <dd>{KIND_TITLES[evidence.kind]}</dd>
        <dt>Authority</dt>
        <dd>{evidence.authority.replace("_", " ")}</dd>
        <dt>Confidence</dt>
        <dd className="mono">{evidence.confidence.toFixed(2)}</dd>
        <dt>Commit</dt>
        <dd className="mono">{shortCommit(evidence.commit)}</dd>
        <dt>Evidence id</dt>
        <dd className="mono">{evidence.id}</dd>
      </dl>
      <ExcerptView excerpt={excerpt} evidence={evidence} />
    </aside>
  );
}
