"use client";

import { useState } from "react";
import type { Evidence, Excerpt, Section, Statement } from "@/lib/types";
import { SECTION_TITLES } from "@/lib/types";

export function CitedAnswer({ statements, evidence, excerpts, grouped = false, empty }: { statements: readonly Statement[]; evidence: readonly Evidence[]; excerpts: Readonly<Record<string, Excerpt>>; grouped?: boolean; empty?: string }) {
  const numbers = new Map(evidence.map((e, i) => [e.id, i + 1]));
  const byId = new Map(evidence.map((e) => [e.id, e]));
  const [selected, setSelected] = useState<string | null>(evidence[0]?.id ?? null);
  const [pulse, setPulse] = useState(0);
  const current = selected ? byId.get(selected) : undefined;
  const excerpt = selected ? excerpts[selected] : undefined;

  const choose = (id: string) => {
    setSelected(id);
    setPulse((p) => p + 1);
  };

  const sections = grouped ? (Object.keys(SECTION_TITLES) as Section[]) : [null];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        {statements.length === 0 ? <p className="rounded-lg border border-divider bg-surface p-4">{empty ?? "No statement met the evidence threshold, so the engine abstained."}</p> : null}
        {sections.map((section) => {
          const list = section ? statements.filter((s) => s.section === section) : statements;
          if (list.length === 0) return null;
          return (
            <section key={section ?? "all"} aria-label={section ? SECTION_TITLES[section] : "Answer"}>
              {section ? <h2 className="mb-2 font-display text-lg font-semibold">{SECTION_TITLES[section]}</h2> : null}
              <ul className="flex flex-col gap-2">
                {list.map((statement, index) => (
                  <li key={index} className="rounded-lg border border-divider bg-surface p-3 leading-relaxed">
                    {statement.text}
                    {statement.evidence_ids.map((id) => (
                      <button key={id} type="button" onClick={() => choose(id)} aria-pressed={selected === id} aria-label={`Show source ${numbers.get(id) ?? ""}`} className={`ml-1 rounded px-1.5 font-mono text-xs ${selected === id ? "bg-accent text-on-accent" : "bg-cite text-text"}`}>
                        {numbers.get(id) ?? "?"}
                      </button>
                    ))}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <aside aria-label="Source excerpt" className="lg:sticky lg:top-20 lg:self-start">
        {current ? (
          <div className="overflow-hidden rounded-lg border border-divider bg-raised">
            <p className="border-b border-divider px-4 py-2 font-mono text-xs text-muted">
              [{numbers.get(current.id)}] {current.path}:{current.line_start}
              {current.line_end !== current.line_start ? `-${current.line_end}` : ""} · {current.kind.replace("_", " ")}
            </p>
            {excerpt ? (
              <pre className="overflow-x-auto py-2 font-mono text-[13px] leading-6">
                {excerpt.lines.map((line, i) => {
                  const n = excerpt.start + i;
                  const hit = n >= current.line_start && n <= current.line_end;
                  return (
                    <div key={`${pulse}-${n}`} className={`flex px-4 ${hit ? "cite-hit" : ""}`}>
                      <span className="w-10 shrink-0 select-none pr-3 text-right text-muted">{n}</span>
                      <span className="whitespace-pre">{line || " "}</span>
                    </div>
                  );
                })}
              </pre>
            ) : (
              <p className="px-4 py-3 text-sm">{current.text}</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted">Choose a citation number to see its source lines.</p>
        )}
      </aside>
    </div>
  );
}
