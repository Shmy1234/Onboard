import { useEffect, useRef, useState } from "react";
import type { Evidence, Excerpt, ReferenceAnswer } from "../lib/types";
import { Citation } from "./shared";
import "./replay.css";

const STAGES = ["Question", "Excerpts", "Answer"] as const;
const LAST_STAGE = STAGES.length - 1;
const REDUCE = "(prefers-reduced-motion: reduce)";
const BEAT_MS = [1000, 2400, 400];

function useReplay() {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const graphic = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing || !graphic.current) return;
    const motion = window.matchMedia(REDUCE);
    const pause = () => setPlaying(false);
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) pause();
    });
    observer.observe(graphic.current);
    const timeout = window.setTimeout(() => {
      if (document.hidden || motion.matches || stage === LAST_STAGE) {
        pause();
      } else {
        setDrawing(true);
        setStage(stage + 1);
      }
    }, BEAT_MS[stage]);
    motion.addEventListener("change", pause);
    document.addEventListener("visibilitychange", pause);
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
      motion.removeEventListener("change", pause);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [playing, stage]);

  function seek(next: number) {
    setPlaying(false);
    setDrawing(false);
    setStage(next);
  }

  function toggle() {
    if (playing) setPlaying(false);
    else if (!document.hidden && !window.matchMedia(REDUCE).matches) {
      if (stage === LAST_STAGE) setStage(0);
      setDrawing(false);
      setPlaying(true);
    }
  }

  return { stage, playing, drawing: playing && drawing, graphic, seek, toggle, setPlaying };
}

function ReplayGraphic(props: {
  readonly count: number;
  readonly stage: number;
  readonly drawing: boolean;
}) {
  const { count, stage, drawing } = props;
  return (
    <>
      <svg
        className="replay-lines"
        viewBox="0 0 300 60"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {Array.from({ length: count }, (_, index) => {
          const y = (60 * (index + 1)) / (count + 1);
          return (
            <g key={index}>
              <path
                className="replay-branch"
                data-active={stage >= 1}
                data-draw={drawing && stage === 1}
                d={`M50 30 C90 30 110 ${y} 150 ${y}`}
                pathLength="1"
              />
              <path
                className="replay-join"
                data-active={stage === LAST_STAGE}
                data-draw={drawing && stage === LAST_STAGE}
                d={`M150 ${y} C190 ${y} 210 30 250 30`}
                pathLength="1"
              />
              <path className="replay-dot" data-active={stage >= 1} d={`M150 ${y - 1}v2`} />
            </g>
          );
        })}
        <path className="replay-dot" data-active="true" d="M50 29v2" />
        <path className="replay-dot" data-active={stage === LAST_STAGE} d="M250 29v2" />
      </svg>
      <ol className="replay-stages" role="list">
        {STAGES.map((label, index) => (
          <li key={label} aria-current={stage === index ? "step" : undefined}>
            {label}
          </li>
        ))}
      </ol>
    </>
  );
}

function ReplaySources(props: {
  readonly sources: readonly Evidence[];
  readonly excerpts: Readonly<Record<string, Excerpt>>;
  readonly selected: string | null;
  readonly onOpen: (id: string) => void;
  readonly onFocus: () => void;
}) {
  const { sources, excerpts, selected, onOpen, onFocus } = props;
  return (
    <ul className="replay-detail" aria-label="Recorded source excerpts" onFocus={onFocus}>
      {sources.map((evidence) => {
        const excerpt = excerpts[evidence.id];
        const lines = excerpt?.lines.slice(
          evidence.line_start - excerpt.start,
          evidence.line_end - excerpt.start + 1,
        );
        return (
          <li key={evidence.id}>
            <Citation evidence={evidence} active={selected === evidence.id} onOpen={onOpen} />
            {lines?.length ? (
              <code>{lines.join("\n")}</code>
            ) : (
              <p className="muted">No excerpt stored.</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function EvidenceReplay(props: {
  readonly answer: ReferenceAnswer;
  readonly byId: ReadonlyMap<string, Evidence>;
  readonly excerpts: Readonly<Record<string, Excerpt>>;
  readonly selected: string | null;
  readonly onOpen: (id: string) => void;
}) {
  const { answer, byId, excerpts, selected, onOpen } = props;
  const { stage, playing, drawing, graphic, seek, toggle, setPlaying } = useReplay();
  const ids = new Set(answer.statements.flatMap((statement) => statement.evidence_ids));
  const sources = [...ids].flatMap((id) => {
    const evidence = byId.get(id);
    return evidence ? [evidence] : [];
  });
  const sourceProps = { sources, excerpts, selected, onOpen, onFocus: () => setPlaying(false) };
  return (
    <section className="evidence-replay" aria-labelledby="replay-title">
      <header className="replay-heading">
        <h3 id="replay-title">Evidence replay</h3>
        <span className="mono muted">Recorded fixture result</span>
      </header>
      <div ref={graphic}>
        <ReplayGraphic count={sources.length} stage={stage} drawing={drawing} />
      </div>
      <div className="replay-controls" role="group" aria-label="Playback controls">
        <button className="button replay-play" type="button" onClick={toggle}>
          {playing ? "Pause" : "Play"}
        </button>
        <button
          className="button"
          type="button"
          aria-disabled={stage === LAST_STAGE}
          onClick={() => {
            if (stage < LAST_STAGE) seek(stage + 1);
          }}
        >
          Step
        </button>
        <button className="button ghost" type="button" onClick={() => seek(0)}>
          Reset
        </button>
      </div>
      <p role="status" className="visually-hidden">
        Replay stage {stage + 1} of {STAGES.length}: {STAGES[stage]}
      </p>
      {stage === 1 ? <ReplaySources {...sourceProps} /> : null}
      {stage === LAST_STAGE ? (
        <ol className="replay-detail" aria-label="Recorded answer">
          {answer.statements.map((statement) => (
            <li key={statement.evidence_ids.join()}>{statement.text}</li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
