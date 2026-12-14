"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Mark } from "@/components/brand/Mark";
import { Copilot } from "@/components/ai/Copilot";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { IconButton } from "@/components/ui/Button";
import { authClient } from "@/lib/auth-client";
import { useModalFocus } from "@/lib/modal";
import { useStored, writeStored } from "@/lib/stored";
import { Chart, Chat, Close, Download, FileText, Home, Library, Panel, Repo, Search, Settings, Sparkle } from "@/components/ui/icons";

export interface PaletteEntry {
  readonly label: string;
  readonly href: string;
  readonly hint: string;
}

interface ShellProps {
  readonly children: ReactNode;
  readonly viewer: { name: string; isGuest: boolean };
  readonly remaining: number;
  readonly limit: number;
  readonly entries: readonly PaletteEntry[];
  readonly turnstileKey: string | null;
}

const NAV = [
  { href: "/app", label: "Dashboard", icon: Home },
  { href: "/app/library", label: "Library", icon: Library },
  { href: "/app/repositories", label: "Repositories", icon: Repo },
  { href: "/app/ask-the-repo", label: "Ask the repo", icon: FileText },
  { href: "/app/evaluation", label: "Evaluation", icon: Chart },
  { href: "/download", label: "Download", icon: Download },
  { href: "/app/ask", label: "Ask AI", icon: Sparkle },
] as const;

export function AppShell({ children, viewer, remaining, limit, entries, turnstileKey }: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const reduced = useReducedMotion();
  const collapsed = useStored("sidebar", "open") === "collapsed";
  const [palette, setPalette] = useState(false);
  const [panel, setPanel] = useState(false);

  const toggleSidebar = () => writeStored("sidebar", collapsed ? "open" : "collapsed");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === "k") {
        event.preventDefault();
        setPalette((v) => !v);
      } else if (key === "j") {
        event.preventDefault();
        setPanel((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const signOut = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  const active = (href: string) => pathname === href || (href !== "/app" && pathname.startsWith(`${href}/`));
  const all = useMemo<PaletteEntry[]>(
    () => [...NAV.map((n) => ({ label: n.label, href: n.href, hint: "Go to" })), { label: "Settings", href: "/app/settings", hint: "Go to" }, ...entries],
    [entries],
  );
  const slide = reduced ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } } : { initial: { x: 24, opacity: 0 }, animate: { x: 0, opacity: 1 }, exit: { x: 24, opacity: 0 } };

  return (
    <>
      <div inert={palette || undefined} className="flex min-h-dvh">
      <aside aria-label="App" className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-divider bg-surface md:flex ${collapsed ? "w-16" : "w-60"}`}>
        <div className="flex h-14 items-center gap-2 px-3">
          <Link href="/" className="flex items-center gap-2 rounded-md px-1" aria-label="Onboard home">
            <Mark size={26} />
            {collapsed ? null : <span className="font-display text-lg font-semibold">Onboard</span>}
          </Link>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 px-2">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} title={collapsed ? label : undefined} className={`flex min-h-10 items-center gap-3 rounded-md px-3 text-sm ${active(href) ? "bg-raised font-medium text-text" : "text-muted hover:bg-raised hover:text-text"}`}>
              <Icon />
              {collapsed ? <span className="sr-only">{label}</span> : label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col gap-0.5 px-2 pb-3">
          <Link href="/app/settings" aria-current={active("/app/settings") ? "page" : undefined} className={`flex min-h-10 items-center gap-3 rounded-md px-3 text-sm ${active("/app/settings") ? "bg-raised font-medium" : "text-muted hover:bg-raised hover:text-text"}`}>
            <Settings />
            {collapsed ? <span className="sr-only">Settings</span> : "Settings"}
          </Link>
          <button type="button" onClick={toggleSidebar} aria-expanded={!collapsed} className="flex min-h-10 items-center gap-3 rounded-md px-3 text-sm text-muted hover:bg-raised hover:text-text">
            <Panel />
            {collapsed ? <span className="sr-only">Expand sidebar</span> : "Collapse sidebar"}
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-divider bg-bg px-3 sm:px-5">
          <Link href="/app" className="rounded-md md:hidden" aria-label="Dashboard"><Mark size={26} /></Link>
          <button type="button" onClick={() => setPalette(true)} className="flex min-h-10 flex-1 items-center gap-2 rounded-md border border-divider bg-raised px-3 text-left text-sm text-muted sm:max-w-sm">
            <Search />
            <span className="flex-1">Search runs and pages</span>
            <kbd className="hidden font-mono text-xs sm:inline">Ctrl K</kbd>
          </button>
          <span className="ml-auto hidden text-sm text-muted lg:inline" title="AI questions left today">{remaining} of {limit} AI questions left</span>
          <IconButton label="Open Ask panel (Ctrl J)" onClick={() => setPanel(true)}><Chat /></IconButton>
          <ThemeToggle />
          {viewer.isGuest ? (
            <Link href="/sign-up" className="hidden min-h-10 items-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent sm:inline-flex">Create account</Link>
          ) : null}
          <button type="button" onClick={signOut} className="min-h-10 rounded-md px-2 text-sm text-muted hover:text-text">Sign out</button>
        </header>
        {viewer.isGuest ? (
          <p className="border-b border-divider bg-surface px-5 py-2 text-sm text-muted">You are exploring the shared guest workspace. It is read-only and resets every night.</p>
        ) : null}
        <main key={pathname} id="main" className="flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-8">{children}</main>
        <nav aria-label="App sections" className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-divider bg-surface py-1 md:hidden">
          {NAV.filter((n) => n.href !== "/download").map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`flex min-h-11 min-w-11 flex-col items-center justify-center rounded-md px-1 text-[11px] ${active(href) ? "text-accent" : "text-muted"}`}>
              <Icon />
              <span className="sr-only sm:not-sr-only">{label}</span>
            </Link>
          ))}
        </nav>
      </div>
      <AnimatePresence>
        {panel ? (
          <motion.aside key="panel" role="dialog" aria-modal="false" aria-label="Ask the copilot" {...slide} transition={{ duration: 0.16 }} className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-divider bg-bg shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-divider px-4">
              <h2 className="font-display text-lg font-semibold">Ask the repo</h2>
              <IconButton label="Close Ask panel" onClick={() => setPanel(false)}><Close /></IconButton>
            </div>
            <div className="flex-1 overflow-y-auto p-4"><Copilot compact turnstileKey={viewer.isGuest ? turnstileKey : null} initialRemaining={remaining} /></div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
      </div>
      {palette ? <CommandPalette entries={all} onClose={() => setPalette(false)} /> : null}
    </>
  );
}

function CommandPalette({ entries, onClose }: { entries: readonly PaletteEntry[]; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (q ? entries.filter((e) => e.label.toLowerCase().includes(q)) : entries).slice(0, 12);
  }, [entries, query]);

  useEffect(() => input.current?.focus(), []);
  useModalFocus(true, dialog, onClose);

  const go = useCallback(
    (entry: PaletteEntry | undefined) => {
      if (!entry) return;
      onClose();
      router.push(entry.href);
    },
    [onClose, router],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[12vh]" onMouseDown={onClose}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-label="Command palette" className="w-full max-w-lg overflow-hidden rounded-lg border border-divider bg-raised shadow-xl" onMouseDown={(e) => e.stopPropagation()}>
        <input
          ref={input}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
            else if (e.key === "ArrowDown") {
              e.preventDefault();
              setIndex((i) => Math.min(i + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setIndex((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") go(results[index]);
          }}
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={results[index] ? `palette-${index}` : undefined}
          aria-label="Search runs and pages"
          placeholder="Search runs and pages"
          className="w-full border-b border-divider bg-transparent px-4 py-3 text-text placeholder:text-muted"
        />
        <ul id="palette-list" role="listbox" className="max-h-80 overflow-y-auto p-1">
          {results.length === 0 ? <li className="px-3 py-2 text-sm text-muted">No matches</li> : null}
          {results.map((entry, i) => (
            <li key={`${entry.href}-${i}`} id={`palette-${i}`} role="option" aria-selected={i === index} onMouseEnter={() => setIndex(i)} onClick={() => go(entry)} className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm ${i === index ? "bg-surface" : ""}`}>
              <span className="truncate">{entry.label}</span>
              <span className="shrink-0 text-xs text-muted">{entry.hint}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
