"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { canMoveFolder } from "@/lib/library";
import { useModalFocus } from "@/lib/modal";
import { useStored, writeStored } from "@/lib/stored";
import { createFolder, deleteFolder, move, rename, setDeleted, setStar, type ActionResult } from "@/server/library/actions";
import { Button } from "@/components/ui/Button";
import { Chart, FileText, Folder, Grid, List, Plus, Repo, Star } from "@/components/ui/icons";

export interface ViewItem {
  readonly id: string;
  readonly folderId: string | null;
  readonly runId: string | null;
  readonly name: string;
  readonly kind: string;
  readonly starred: boolean;
  readonly repository: string | null;
  readonly href: string;
  readonly source: string;
}

export interface ViewFolder {
  readonly id: string;
  readonly parentId: string | null;
  readonly name: string;
}

type Entry = { type: "folder"; folder: ViewFolder } | { type: "item"; item: ViewItem };
type Toast = { message: string; undo?: () => Promise<void> };

const KIND_ICON: Record<string, typeof FileText> = { repository: Repo, evaluation: Chart, answer: FileText };

export function LibraryView({ initialItems, initialFolders, folderId, readOnly, recent }: { initialItems: readonly ViewItem[]; initialFolders: readonly ViewFolder[]; folderId: string | null; readOnly: boolean; recent: readonly ViewItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [folders, setFolders] = useState(initialFolders);
  const view = useStored("library-view", "grid") === "list" ? "list" : "grid";
  const [seen, setSeen] = useState({ initialItems, initialFolders });
  if (seen.initialItems !== initialItems || seen.initialFolders !== initialFolders) {
    setSeen({ initialItems, initialFolders });
    setItems(initialItems);
    setFolders(initialFolders);
  }
  const [starredOnly, setStarredOnly] = useState(false);
  const [selected, setSelected] = useState(0);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [moving, setMoving] = useState<Entry | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const moveDialogRef = useRef<HTMLDivElement>(null);
  const closeMove = useCallback(() => setMoving(null), []);
  useModalFocus(Boolean(moving), moveDialogRef, closeMove);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const entries = useMemo<Entry[]>(() => {
    const subfolders = starredOnly ? [] : folders.filter((f) => f.parentId === folderId).sort((a, b) => a.name.localeCompare(b.name));
    const list = (starredOnly ? items.filter((i) => i.starred) : items.filter((i) => i.folderId === folderId)).slice().sort((a, b) => a.name.localeCompare(b.name));
    return [...subfolders.map((folder) => ({ type: "folder" as const, folder })), ...list.map((item) => ({ type: "item" as const, item }))];
  }, [folders, items, folderId, starredOnly]);

  const keyOf = (e: Entry) => (e.type === "folder" ? `f:${e.folder.id}` : `i:${e.item.id}`);
  const nameOf = (e: Entry) => (e.type === "folder" ? e.folder.name : e.item.name);

  async function run(action: Promise<ActionResult>, revert: () => void, toastMessage?: string, undo?: () => Promise<void>) {
    const result = await action;
    if (!result.ok) {
      revert();
      setToast({ message: result.error ?? "That did not save." });
      return;
    }
    if (toastMessage) setToast({ message: toastMessage, undo });
    router.refresh();
  }

  const setView2 = (next: "grid" | "list") => writeStored("library-view", next);

  function toggleStar(item: ViewItem) {
    const before = items;
    setItems(items.map((i) => (i.id === item.id ? { ...i, starred: !i.starred } : i)));
    void run(setStar(item.id, !item.starred), () => setItems(before));
  }

  function remove(entry: Entry) {
    if (entry.type === "item") {
      const before = items;
      setItems(items.filter((i) => i.id !== entry.item.id));
      void run(setDeleted(entry.item.id, true), () => setItems(before), `Deleted ${entry.item.name}`, async () => {
        setItems(before);
        await setDeleted(entry.item.id, false);
        router.refresh();
      });
    } else {
      const before = folders;
      setFolders(folders.filter((f) => f.id !== entry.folder.id));
      void run(deleteFolder(entry.folder.id), () => setFolders(before), `Deleted folder ${entry.folder.name}`);
    }
  }

  function commitRename(entry: Entry, value: string) {
    setRenaming(null);
    const old = nameOf(entry);
    const name = value.trim();
    if (!name || name === old) return;
    if (entry.type === "item") {
      const before = items;
      setItems(items.map((i) => (i.id === entry.item.id ? { ...i, name } : i)));
      void run(rename("item", entry.item.id, name), () => setItems(before), `Renamed to ${name}`, async () => {
        setItems(before);
        await rename("item", entry.item.id, old);
        router.refresh();
      });
    } else {
      const before = folders;
      setFolders(folders.map((f) => (f.id === entry.folder.id ? { ...f, name } : f)));
      void run(rename("folder", entry.folder.id, name), () => setFolders(before), `Renamed to ${name}`, async () => {
        setFolders(before);
        await rename("folder", entry.folder.id, old);
        router.refresh();
      });
    }
  }

  function moveTo(entry: Entry, target: string | null) {
    setMoving(null);
    const targetName = target ? (folders.find((f) => f.id === target)?.name ?? "folder") : "Library";
    if (entry.type === "item") {
      const from = entry.item.folderId;
      if (from === target) return;
      const before = items;
      setItems(items.map((i) => (i.id === entry.item.id ? { ...i, folderId: target } : i)));
      void run(move("item", entry.item.id, target), () => setItems(before), `Moved to ${targetName}`, async () => {
        setItems(before);
        await move("item", entry.item.id, from);
        router.refresh();
      });
    } else {
      const from = entry.folder.parentId;
      if (from === target || !canMoveFolder(folders, entry.folder.id, target)) {
        setToast({ message: "A folder cannot move inside itself." });
        return;
      }
      const before = folders;
      setFolders(folders.map((f) => (f.id === entry.folder.id ? { ...f, parentId: target } : f)));
      void run(move("folder", entry.folder.id, target), () => setFolders(before), `Moved to ${targetName}`, async () => {
        setFolders(before);
        await move("folder", entry.folder.id, from);
        router.refresh();
      });
    }
  }

  async function newFolder() {
    const result = await createFolder("New folder", folderId);
    if (!result.ok || !result.id) {
      setToast({ message: result.error ?? "Could not create the folder." });
      return;
    }
    setFolders([...folders, { id: result.id, parentId: folderId, name: "New folder" }]);
    setRenaming(`f:${result.id}`);
    router.refresh();
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (renaming || entries.length === 0) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target?.hasAttribute("data-entry")) return;
    const columns = view === "grid" ? Math.max(1, Math.round((gridRef.current?.clientWidth ?? 800) / 240)) : 1;
    const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns };
    const entry = entries[selected];
    if (event.key in step) {
      event.preventDefault();
      const next = Math.min(entries.length - 1, Math.max(0, selected + (step[event.key] ?? 0)));
      setSelected(next);
      gridRef.current?.querySelectorAll<HTMLElement>("[data-entry]")[next]?.focus();
    } else if (event.key === "Enter" && entry) {
      event.preventDefault();
      router.push(entry.type === "folder" ? `/app/library/${entry.folder.id}` : entry.item.href);
    } else if (!readOnly && entry && event.key === "F2") {
      event.preventDefault();
      setRenaming(keyOf(entry));
    } else if (!readOnly && entry && event.key === "Delete") {
      event.preventDefault();
      remove(entry);
    } else if (!readOnly && entry?.type === "item" && event.key.toLowerCase() === "s") {
      event.preventDefault();
      toggleStar(entry.item);
    } else if (!readOnly && entry && event.key.toLowerCase() === "m") {
      event.preventDefault();
      setMoving(entry);
    }
  }

  function onDrop(event: DragEvent, target: string | null) {
    event.preventDefault();
    setDropTarget(null);
    const key = event.dataTransfer.getData("text/plain");
    const entry = entries.find((e) => keyOf(e) === key);
    if (entry && !(entry.type === "folder" && entry.folder.id === target)) moveTo(entry, target);
  }

  const parent = folderId ? (folders.find((f) => f.id === folderId)?.parentId ?? null) : undefined;

  return (
    <>
      <div inert={Boolean(moving) || undefined}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {!readOnly ? <Button type="button" icon={<Plus />} onClick={newFolder}>New folder</Button> : null}
        <button type="button" aria-pressed={starredOnly} onClick={() => setStarredOnly((v) => !v)} className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm ${starredOnly ? "border-accent" : "border-divider text-muted"}`}><Star /> Starred</button>
        <div className="ml-auto flex rounded-md border border-divider" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "grid"} onClick={() => setView2("grid")} className={`inline-flex min-h-11 min-w-11 items-center justify-center ${view === "grid" ? "bg-surface text-text" : "text-muted"}`} aria-label="Grid view"><Grid /></button>
          <button type="button" aria-pressed={view === "list"} onClick={() => setView2("list")} className={`inline-flex min-h-11 min-w-11 items-center justify-center ${view === "list" ? "bg-surface text-text" : "text-muted"}`} aria-label="List view"><List /></button>
        </div>
      </div>
      {folderId === null && !starredOnly && recent.length > 0 ? (
        <section aria-labelledby="recent" className="mb-6">
          <h2 id="recent" className="mb-2 text-sm font-medium text-muted">Recent</h2>
          <ul className="flex gap-2 overflow-x-auto pb-1">
            {recent.map((item) => (
              <li key={item.id} className="shrink-0"><Link href={item.href} className="inline-flex min-h-10 max-w-64 items-center gap-2 truncate rounded-md border border-divider bg-surface px-3 text-sm hover:border-accent"><span className="truncate">{item.name}</span></Link></li>
            ))}
          </ul>
        </section>
      ) : null}
      {parent !== undefined && !readOnly ? (
        <div onDragOver={(e) => { e.preventDefault(); setDropTarget("up"); }} onDragLeave={() => setDropTarget(null)} onDrop={(e) => onDrop(e, parent)} className={`mb-3 rounded-md border border-dashed px-3 py-2 text-sm text-muted ${dropTarget === "up" ? "border-accent" : "border-divider"}`}>Drop here to move up a level</div>
      ) : null}
      <p id="library-help" className="sr-only">Use arrow keys to move between items, Enter to open{readOnly ? "" : ", F2 to rename, M to move, S to star, Delete to delete"}.</p>
      {entries.length === 0 ? (
        <p className="rounded-lg border border-dashed border-divider p-8 text-center text-muted">{starredOnly ? "No starred runs yet." : readOnly ? "This folder is empty." : "This folder is empty. Save a run from any feature page, or drag one here."}</p>
      ) : (
        <div ref={gridRef} role="grid" aria-label="Library" aria-describedby="library-help" onKeyDown={onKey} className={view === "grid" ? "grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3" : "flex flex-col divide-y divide-divider rounded-lg border border-divider"}>
          {entries.map((entry, index) => {
            const key = keyOf(entry);
            const isFolder = entry.type === "folder";
            const href = isFolder ? `/app/library/${entry.folder.id}` : entry.item.href;
            const Icon = isFolder ? Folder : (KIND_ICON[entry.item.kind] ?? FileText);
            return (
              <div
                key={key}
                role="row"
                draggable={!readOnly && renaming !== key}
                onDragStart={(e) => e.dataTransfer.setData("text/plain", key)}
                onDragOver={isFolder && !readOnly ? (e) => { e.preventDefault(); setDropTarget(entry.folder.id); } : undefined}
                onDragLeave={isFolder ? () => setDropTarget(null) : undefined}
                onDrop={isFolder && !readOnly ? (e) => onDrop(e, entry.folder.id) : undefined}
                className={`group relative flex items-center gap-3 bg-surface transition-transform duration-150 motion-reduce:transform-none ${view === "grid" ? "flex-col items-start rounded-lg border p-4 hover:-translate-y-0.5" : "px-3 py-2"} ${dropTarget === (isFolder ? entry.folder.id : "") ? "border-accent" : "border-divider"} ${selected === index ? "ring-1 ring-accent" : ""}`}
              >
                <div role="gridcell" className="flex min-w-0 flex-1 items-center gap-3">
                  <span className={isFolder ? "text-accent" : "text-muted"}><Icon /></span>
                  {renaming === key ? (
                    <input
                      autoFocus
                      defaultValue={nameOf(entry)}
                      aria-label="New name"
                      maxLength={120}
                      onBlur={(e) => commitRename(entry, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitRename(entry, e.currentTarget.value);
                        if (e.key === "Escape") setRenaming(null);
                      }}
                      className="min-h-9 min-w-0 flex-1 rounded border border-accent bg-raised px-2"
                    />
                  ) : (
                    <Link data-entry href={href} onFocus={() => setSelected(index)} className="min-w-0 flex-1 truncate font-medium after:absolute after:inset-0 hover:text-accent">
                      {nameOf(entry)}
                    </Link>
                  )}
                </div>
                {entry.type === "item" ? (
                  <div role="gridcell" className="relative text-xs text-muted">{entry.item.repository ?? "local"} · {entry.item.source === "desktop" ? "desktop" : entry.item.kind}</div>
                ) : null}
                {!readOnly && renaming !== key ? (
                  <div role="gridcell" className={`relative z-10 flex gap-1 ${view === "grid" ? "" : "ml-auto"}`}>
                    {entry.type === "item" ? (
                      <button type="button" onClick={() => toggleStar(entry.item)} aria-pressed={entry.item.starred} aria-label={entry.item.starred ? `Unstar ${entry.item.name}` : `Star ${entry.item.name}`} className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded ${entry.item.starred ? "text-accent" : "text-muted hover:text-text"}`}><Star filled={entry.item.starred} /></button>
                    ) : null}
                    <button type="button" onClick={() => setRenaming(key)} className="min-h-9 rounded px-2 text-xs text-muted hover:text-text">Rename</button>
                    <button type="button" onClick={() => setMoving(entry)} className="min-h-9 rounded px-2 text-xs text-muted hover:text-text">Move</button>
                    <button type="button" onClick={() => remove(entry)} className="min-h-9 rounded px-2 text-xs text-muted hover:text-danger">Delete</button>
                  </div>
                ) : null}
                {readOnly && entry.type === "item" && entry.item.runId ? (
                  <div role="gridcell" className="relative z-10">
                    <Link href={`/sign-up?duplicate=${encodeURIComponent(entry.item.runId)}`} className="text-xs text-accent underline underline-offset-4">Duplicate to my workspace</Link>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
      </div>
      {moving ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onMouseDown={closeMove}>
          <div ref={moveDialogRef} role="dialog" aria-modal="true" aria-labelledby="move-title" className="w-full max-w-sm rounded-lg border border-divider bg-raised p-4" onMouseDown={(e) => e.stopPropagation()}>
            <h2 id="move-title" className="font-display text-lg font-semibold">Move {nameOf(moving)}</h2>
            <ul className="mt-3 max-h-72 overflow-y-auto">
              {[{ id: null, name: "Library" }, ...folders.filter((f) => moving.type === "item" || canMoveFolder(folders, moving.folder.id, f.id))].map((f, i) => (
                <li key={f.id ?? "root"}><button type="button" autoFocus={i === 0} onClick={() => moveTo(moving, f.id)} className="flex min-h-10 w-full items-center gap-2 rounded px-2 text-left text-sm hover:bg-surface"><Folder /> {f.name}</button></li>
              ))}
            </ul>
            <div className="mt-3 flex justify-end"><Button type="button" onClick={closeMove}>Cancel</Button></div>
          </div>
        </div>
      ) : null}
      <div aria-live="polite" className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 md:bottom-6">
        {toast ? (
          <div className="flex items-center gap-4 rounded-lg border border-divider bg-raised px-4 py-3 text-sm shadow-lg">
            <span>{toast.message}</span>
            {toast.undo ? <button type="button" onClick={() => { const undo = toast.undo; setToast(null); void undo?.(); }} className="font-medium text-accent underline underline-offset-4">Undo</button> : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
