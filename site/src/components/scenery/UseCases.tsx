"use client";

import { useRef } from "react";
import { IconButton } from "@/components/ui/Button";
import { ArrowLeft, ArrowRight } from "@/components/ui/icons";
import { GuestButton } from "@/components/shell/GuestButton";

export interface UseCase {
  readonly id: string;
  readonly title: string;
  readonly outcome: string;
  readonly question: string;
  readonly lines: readonly { readonly text: string; readonly cite: string }[];
  readonly footnote: string;
  readonly next: string;
}

export function UseCases({ cases }: { cases: readonly UseCase[] }) {
  const track = useRef<HTMLUListElement>(null);
  const scroll = (direction: number) => {
    const element = track.current;
    if (!element) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: reduced ? "auto" : "smooth" });
  };
  return (
    <section aria-labelledby="use-cases" className="reveal mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 id="use-cases" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Four questions from the run library</h2>
        <div className="flex gap-1">
          <IconButton label="Previous scenario" onClick={() => scroll(-1)}><ArrowLeft /></IconButton>
          <IconButton label="Next scenario" onClick={() => scroll(1)}><ArrowRight /></IconButton>
        </div>
      </div>
      <ul ref={track} className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:thin]" aria-label="Scenarios">
        {cases.map((c) => (
          <li key={c.id} className="depth flex w-[86%] shrink-0 snap-start flex-col border-t-2 border-accent bg-raised p-5 sm:w-[46%] lg:w-[31%]">
            <h3 className="font-display text-lg font-semibold">{c.title}</h3>
            <p className="mt-1 text-sm text-muted">{c.outcome}</p>
            <figure className="mt-4 flex-1 border-l border-divider pl-3 font-mono text-[0.8rem] leading-relaxed">
              <figcaption className="text-muted">{c.question}</figcaption>
              {c.lines.length === 0 ? (
                <p className="mt-2">No answer. No evidence line scored above the threshold.</p>
              ) : (
                <ol className="mt-2 space-y-1">
                  {c.lines.map((line) => (
                    <li key={line.cite + line.text}>
                      <span>{line.text}</span> <span className="text-accent">{line.cite}</span>
                    </li>
                  ))}
                </ol>
              )}
            </figure>
            <p className="mt-3 text-xs text-muted">{c.footnote}</p>
            <GuestButton next={c.next} label="Open in demo" variant="secondary" className="mt-4" />
          </li>
        ))}
      </ul>
    </section>
  );
}
