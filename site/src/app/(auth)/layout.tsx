import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/Mark";
import { Mountains } from "@/components/scenery/Mountains";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main id="main" className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" aria-label="Onboard home" className="self-start rounded-md"><Wordmark /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
      </main>
      <div className="relative hidden border-l border-divider lg:block">
        <Mountains still />
      </div>
    </div>
  );
}
