import { useMemo, useRef, useState } from "react";
import { filterEvidence } from "../lib/evidence";
import { KIND_TITLES, type Brief, type Evidence, type Kind } from "../lib/types";
import { EmptyState, location } from "./shared";

function Filters(props: {
  readonly searchRef: React.RefObject<HTMLInputElement | null>;
  readonly kind: Kind | "all";
  readonly text: string;
  readonly shown: number;
  readonly total: number;
  readonly onKind: (kind: Kind | "all") => void;
  readonly onText: (text: string) => void;
  readonly onClear: () => void;
}) {
  const { kind, text, shown, total, onKind, onText, onClear } = props;
  const filtered = kind !== "all" || text.trim() !== "";
  return (
    <div className="filters" role="search" aria-label="Filter evidence">
      <label>
        <span className="visually-hidden">Filter by kind</span>
        <select
          value={kind}
          onChange={(event) => {
            const next = event.target.value;
            onKind(next in KIND_TITLES ? (next as Kind) : "all");
          }}
        >
          <option value="all">All kinds</option>
          {(Object.keys(KIND_TITLES) as Kind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_TITLES[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="filter-search">
        <span className="visually-hidden">Search evidence</span>
        <input
          ref={props.searchRef}
          type="search"
          value={text}
          placeholder="Search path or text"
          onChange={(event) => {
            onText(event.target.value);
          }}
        />
      </label>
      {filtered ? (
        <button type="button" className="button ghost small" onClick={onClear}>
          Clear filters
        </button>
      ) : null}
      <span className="muted mono" role="status" aria-live="polite">
        {shown} / {total}
        <span className="visually-hidden"> matching records</span>
      </span>
    </div>
  );
}

function EvidenceTable(props: {
  readonly rows: readonly Evidence[];
  readonly selected: string | null;
  readonly onOpen: (id: string) => void;
}) {
  const { rows, selected, onOpen } = props;
  return (
    <div className="table-wrap" role="region" aria-label="Evidence records" tabIndex={0}>
      <table>
        <caption className="visually-hidden">Extracted evidence records</caption>
        <thead>
          <tr>
            <th scope="col">Source</th>
            <th scope="col">Kind</th>
            <th scope="col">Text</th>
            <th scope="col" className="num">
              Confidence
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => {
            const active = selected === e.id;
            const source = location(e);
            return (
              <tr key={e.id} className={active ? "selected" : undefined}>
                <td>
                  <button
                    type="button"
                    className="link mono"
                    aria-pressed={active}
                    aria-controls={active ? "citation-panel" : undefined}
                    aria-label={`Inspect evidence ${source}`}
                    onClick={() => {
                      onOpen(e.id);
                    }}
                  >
                    {source}
                  </button>
                </td>
                <td>{KIND_TITLES[e.kind]}</td>
                <td className="mono">{e.text}</td>
                <td className="num mono">{e.confidence.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function EvidenceBrowser(props: {
  readonly brief: Brief;
  readonly selected: string | null;
  readonly onOpen: (id: string) => void;
}) {
  const { brief, selected, onOpen } = props;
  const [kind, setKind] = useState<Kind | "all">("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const rows = useMemo(() => filterEvidence(brief.evidence, kind, text), [brief, kind, text]);
  const clear = () => {
    setKind("all");
    searchRef.current?.focus();
    setText("");
  };
  return (
    <section aria-labelledby="ev-title" className="stack data-workspace">
      <div className="view-heading">
        <h1 id="ev-title">Evidence browser</h1>
        <p className="muted">
          {brief.evidence.length} records extracted deterministically; the same commit always gives
          the same records.
        </p>
      </div>
      <Filters
        searchRef={searchRef}
        kind={kind}
        text={text}
        shown={rows.length}
        total={brief.evidence.length}
        onKind={setKind}
        onText={setText}
        onClear={clear}
      />
      {rows.length === 0 ? (
        <EmptyState title="No matching records">
          <span>No evidence matches the current filter. </span>
          <button type="button" className="button ghost small" onClick={clear}>
            Clear filters
          </button>
        </EmptyState>
      ) : (
        <EvidenceTable rows={rows} selected={selected} onOpen={onOpen} />
      )}
    </section>
  );
}
