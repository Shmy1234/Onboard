import { useMemo, useState } from "react";
import { KIND_TITLES, type Brief, type Evidence, type Kind } from "../lib/types";
import { EmptyState, location } from "./shared";

function Filters(props: {
  readonly kind: Kind | "all";
  readonly text: string;
  readonly shown: number;
  readonly total: number;
  readonly onKind: (kind: Kind | "all") => void;
  readonly onText: (text: string) => void;
}) {
  const { kind, text, shown, total, onKind, onText } = props;
  return (
    <div className="filters">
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
      <label>
        <span className="visually-hidden">Search evidence</span>
        <input
          type="search"
          value={text}
          placeholder="Search path or text"
          onChange={(event) => {
            onText(event.target.value);
          }}
        />
      </label>
      <span className="muted mono">
        {shown} / {total}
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
    <div className="table-wrap">
      <table>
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
          {rows.map((e) => (
            <tr key={e.id} className={selected === e.id ? "selected" : undefined}>
              <td>
                <button
                  type="button"
                  className="link mono"
                  onClick={() => {
                    onOpen(e.id);
                  }}
                >
                  {location(e)}
                </button>
              </td>
              <td>{KIND_TITLES[e.kind]}</td>
              <td className="mono">{e.text}</td>
              <td className="num mono">{e.confidence.toFixed(2)}</td>
            </tr>
          ))}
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
  const [text, setText] = useState("");
  const rows = useMemo(
    () =>
      brief.evidence.filter(
        (e) =>
          (kind === "all" || e.kind === kind) &&
          `${e.path} ${e.text}`.toLowerCase().includes(text.trim().toLowerCase()),
      ),
    [brief, kind, text],
  );
  return (
    <section aria-labelledby="ev-title" className="stack">
      <div>
        <h1 id="ev-title">Evidence browser</h1>
        <p className="muted">
          {brief.evidence.length} records extracted deterministically; the same commit always gives
          the same records.
        </p>
      </div>
      <Filters
        kind={kind}
        text={text}
        shown={rows.length}
        total={brief.evidence.length}
        onKind={setKind}
        onText={setText}
      />
      {rows.length === 0 ? (
        <EmptyState title="No matching records">Clear the filter to see all evidence.</EmptyState>
      ) : (
        <EvidenceTable rows={rows} selected={selected} onOpen={onOpen} />
      )}
    </section>
  );
}
