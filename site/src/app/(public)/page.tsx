import type { CSSProperties } from "react";
import { GuestButton } from "@/components/shell/GuestButton";
import { Mountains } from "@/components/scenery/Mountains";
import { UseCases } from "@/components/scenery/UseCases";
import { fixtureMetrics } from "@/lib/manifest";
import { buildUseCases } from "@/lib/use-cases";

export default function Home() {
  const intent = fixtureMetrics("intent");
  return (
    <>
      <section className="relative isolate min-h-[min(88dvh,760px)] overflow-hidden border-b border-divider">
        <Mountains />
        <div aria-hidden="true" className="hero-veil pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-48 pt-14 sm:px-6 sm:pt-20 lg:pb-56">
          <p className="rise font-mono text-sm text-muted">Code intelligence that shows its work</p>
          <h1 style={{ "--i": 1 } as CSSProperties} className="rise mt-3 max-w-2xl font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Ask a repository how to start. Every answer cites a file and line.
          </h1>
          <p style={{ "--i": 2 } as CSSProperties} className="rise mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Onboard reads the README, CONTRIBUTING file and source tree, then answers setup and contribution questions with ranked evidence, or abstains. Across two fixtures, intent-aware search averaged {intent.recall} citation recall versus {fixtureMetrics("lexical").recall} for keyword search. It correctly declined {intent.abstention} of unanswerable questions.
          </p>
          <div style={{ "--i": 3 } as CSSProperties} className="rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <GuestButton />
            <p className="text-sm text-muted">Opens a shared guest workspace with saved runs. No sign-up needed.</p>
          </div>
        </div>
      </section>
      <UseCases cases={buildUseCases()} />
    </>
  );
}
