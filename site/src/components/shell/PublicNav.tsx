import Link from "next/link";
import { Wordmark } from "@/components/brand/Mark";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function PublicNav() {
  return (
    <header className="relative z-20 border-b border-divider/70 bg-bg/95">
      <nav aria-label="Main" className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Onboard home" className="rounded-md">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-1 text-sm">
          <Link href="/download" className="hidden rounded-md px-3 py-2 text-muted hover:text-text sm:inline-block">Download</Link>
          <Link href="/ai" className="hidden rounded-md px-3 py-2 text-muted hover:text-text sm:inline-block">How the AI works</Link>
          <ThemeToggle />
          <Link href="/sign-in" className="rounded-md px-3 py-2 font-medium hover:text-accent">Sign in</Link>
        </div>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-divider">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>Onboard v0.2.0. Results come from two hand-written fixture repositories.</p>
        <ul className="flex flex-wrap gap-4">
          <li><Link className="hover:text-text" href="/privacy">Privacy</Link></li>
          <li><Link className="hover:text-text" href="/terms">Terms</Link></li>
          <li><Link className="hover:text-text" href="/ai">AI</Link></li>
          <li><Link className="hover:text-text" href="/download">Download</Link></li>
          <li><a className="hover:text-text" href="https://github.com/Shmy1234/Onboard">Source</a></li>
        </ul>
      </div>
    </footer>
  );
}
