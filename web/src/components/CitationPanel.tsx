import { useEffect, useRef, useSyncExternalStore } from "react";
import { sourceId, KIND_TITLES, type Evidence, type Excerpt } from "../lib/types";
import { CopyButton } from "./CopyButton";
import { location } from "./shared";

const COMPACT = "(max-width: 899px)";

function subscribeToCompact(update: () => void) {
  const query = window.matchMedia(COMPACT);
  query.addEventListener("change", update);
  return () => {
    query.removeEventListener("change", update);
  };
}

function ExcerptView(props: {
  readonly excerpt: Excerpt | undefined;
  readonly evidence: Evidence;
}) {
  const { excerpt, evidence } = props;
  const excerptRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = excerptRef.current;
    const firstHit = view?.querySelector<HTMLElement>(".hit");
    if (!view || !firstHit) return;
    view.scrollTop = firstHit.offsetTop - firstHit.offsetHeight * 2;
    view.scrollLeft = 0;
  }, [evidence, excerpt]);
  return excerpt ? (
    <div
      className="excerpt"
      ref={excerptRef}
      role="region"
      tabIndex={0}
      aria-label={`Excerpt of ${excerpt.path}`}
    >
      {excerpt.lines.map((line, offset) => {
        const number = excerpt.start + offset;
        const hit = number >= evidence.line_start && number <= evidence.line_end;
        return (
          <div key={number} className={hit ? "line hit" : "line"}>
            <span className="gutter" aria-hidden="true">
              {number}
            </span>
            {hit ? <span className="visually-hidden">Cited line {number}: </span> : null}
            <code>{line || " "}</code>
          </div>
        );
      })}
    </div>
  ) : (
    <p className="muted">No excerpt stored for this record.</p>
  );
}

function EvidenceFacts(props: { readonly evidence: Evidence }) {
  const { evidence } = props;
  return (
    <dl className="facts">
      <dt>Kind</dt>
      <dd>{KIND_TITLES[evidence.kind]}</dd>
      <dt>Authority</dt>
      <dd>{evidence.authority.replace("_", " ")}</dd>
      <dt>Confidence</dt>
      <dd className="mono">{evidence.confidence.toFixed(2)}</dd>
      <dt>{evidence.snapshot ? "Local index snapshot" : "Fixture digest"}</dt>
      <dd className="mono">{sourceId(evidence)}</dd>
      <dt>Evidence id</dt>
      <dd className="mono">{evidence.id}</dd>
    </dl>
  );
}

function getCompactSnapshot(): boolean {
  return window.matchMedia(COMPACT).matches;
}

function restoreOpenerFocus(opener: HTMLElement | null): void {
  if (!opener) return;
  if (opener.isConnected) opener.focus();
  else document.getElementById("main")?.focus();
}

function activeCitationControl(): HTMLElement | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return null;
  return active.closest('[aria-controls="citation-panel"]') ? active : null;
}

function useCitationDialog(evidence: Evidence | undefined, compact: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!evidence) {
      restoreOpenerFocus(openerRef.current);
      openerRef.current = null;
      return;
    }
    openerRef.current = activeCitationControl() ?? openerRef.current;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const excerpt = (dialog ?? panelRef.current)?.querySelector<HTMLElement>(".excerpt");
    (excerpt ?? closeRef.current)?.focus({ preventScroll: Boolean(dialog) });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    if (!compact) window.addEventListener("keydown", onKey);
    return () => {
      if (dialog?.open) dialog.close();
      window.removeEventListener("keydown", onKey);
    };
  }, [compact, evidence, onClose]);
  return { dialogRef, panelRef, closeRef };
}

function ExcerptHeading(props: {
  readonly evidence: Evidence;
  readonly excerpt: Excerpt | undefined;
}) {
  const { evidence, excerpt } = props;
  return (
    <div className="excerpt-heading">
      <h3>Source excerpt</h3>
      {excerpt ? (
        <CopyButton
          key={evidence.id}
          text={
            (evidence.snapshot
              ? `${location(evidence)} (Local index snapshot ${evidence.snapshot})\n`
              : "") + excerpt.lines.join("\n")
          }
          label="Copy excerpt"
        />
      ) : null}
    </div>
  );
}

export function CitationPanel(props: {
  readonly evidence: Evidence | undefined;
  readonly excerpt: Excerpt | undefined;
  readonly onClose: () => void;
}) {
  const { evidence, excerpt, onClose } = props;
  const compact = useSyncExternalStore(subscribeToCompact, getCompactSnapshot, () => false);
  const { dialogRef, panelRef, closeRef } = useCitationDialog(evidence, compact, onClose);
  if (!evidence) return null;
  const contents = (
    <>
      <header className="panel-head">
        <div>
          <p className="eyebrow">Cited evidence</p>
          <h2 id="citation-panel-title" className="mono">
            {location(evidence)}
          </h2>
        </div>
        <button
          ref={closeRef}
          type="button"
          className="button ghost"
          aria-label="Close cited evidence panel"
          onClick={onClose}
        >
          Close
        </button>
      </header>
      <ExcerptHeading evidence={evidence} excerpt={excerpt} />
      <ExcerptView key={evidence.id} excerpt={excerpt} evidence={evidence} />
      <EvidenceFacts evidence={evidence} />
    </>
  );
  return compact ? (
    <dialog
      id="citation-panel"
      className="panel"
      ref={dialogRef}
      aria-labelledby="citation-panel-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {contents}
    </dialog>
  ) : (
    <aside
      id="citation-panel"
      ref={panelRef}
      className="panel"
      aria-labelledby="citation-panel-title"
    >
      {contents}
    </aside>
  );
}
