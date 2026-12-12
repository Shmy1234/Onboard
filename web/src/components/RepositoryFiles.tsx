import { useMemo, useState } from "react";
import type { Evidence } from "../lib/types";
import { location } from "./shared";

interface FileNode {
  readonly children: Map<string, FileNode>;
  readonly records: Evidence[];
}

interface Selection {
  readonly selected: string | null;
  readonly onOpen: (id: string) => void;
}

function buildTree(evidence: readonly Evidence[]): FileNode {
  const root: FileNode = { children: new Map(), records: [] };
  for (const record of evidence) {
    let node = root;
    for (const segment of record.path.split("/")) {
      let child = node.children.get(segment);
      if (!child) {
        child = { children: new Map(), records: [] };
        node.children.set(segment, child);
      }
      node = child;
    }
    node.records.push(record);
  }
  return root;
}

function SourceLink(props: Selection & { readonly label: string; readonly evidence: Evidence }) {
  const { label, evidence, selected, onOpen } = props;
  const active = evidence.id === selected;
  return (
    <button
      type="button"
      className="tree-link"
      title={location(evidence)}
      aria-label={`${label}, open source ${location(evidence)}`}
      aria-pressed={active}
      aria-controls={active ? "citation-panel" : undefined}
      onClick={() => onOpen(evidence.id)}
    >
      {label}
    </button>
  );
}

function Branch(props: Selection & { readonly name: string; readonly node: FileNode }) {
  const { name, node, ...selection } = props;
  const [first] = node.records;
  if (first && node.records.length === 1 && node.children.size === 0) {
    return <SourceLink label={name} evidence={first} {...selection} />;
  }
  return (
    <details className="tree-branch" open={!first}>
      <summary>
        {name}
        {first ? "" : "/"}
      </summary>
      <ul className="tree-list">
        {node.records.map((record) => (
          <li key={record.id}>
            <SourceLink
              label={`L${location(record).slice(record.path.length + 1)}`}
              evidence={record}
              {...selection}
            />
          </li>
        ))}
        <Branches node={node} {...selection} />
      </ul>
    </details>
  );
}

function Branches(props: Selection & { readonly node: FileNode }) {
  const { node, ...selection } = props;
  const entries = [...node.children].sort(([left], [right]) => left.localeCompare(right));
  return entries.map(([name, child]) => (
    <li key={name}>
      <Branch name={name} node={child} {...selection} />
    </li>
  ));
}

export function RepositoryFiles(
  props: Selection & {
    readonly evidence: readonly Evidence[];
    readonly name: string;
  },
) {
  const { name, evidence, ...selection } = props;
  const root = useMemo(() => buildTree(evidence), [evidence]);
  const [expanded, setExpanded] = useState(false);
  return (
    <aside className="files" aria-label="Repository files">
      <div className="files-head">
        <h2>Indexed files</h2>
        <span className="muted">{evidence.length} evidence records</span>
      </div>
      <button
        type="button"
        className="files-toggle"
        aria-expanded={expanded}
        aria-controls="indexed-files"
        onClick={() => setExpanded(!expanded)}
      >
        Indexed files <span className="muted">{evidence.length} records</span>
      </button>
      <div id="indexed-files" className={expanded ? "files-body expanded" : "files-body"}>
        <p className="tree-root">{name}/</p>
        {root.children.size > 0 ? (
          <ul className="tree-list">
            <Branches node={root} {...selection} />
          </ul>
        ) : (
          <p className="muted">No files in this index.</p>
        )}
      </div>
    </aside>
  );
}
