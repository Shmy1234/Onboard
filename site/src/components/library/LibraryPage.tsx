import Link from "next/link";
import { notFound } from "next/navigation";
import { LibraryView } from "./LibraryView";
import { PageHeader } from "@/components/ui/Page";
import { breadcrumbs } from "@/lib/library";
import { requireViewer } from "@/server/auth/session";
import { allFolders, allItems, itemHref, recentItems, workspaceFor } from "@/server/library";

export async function LibraryPage({ folderId }: { folderId: string | null }) {
  const viewer = await requireViewer();
  const workspace = await workspaceFor(viewer);
  const [items, folders] = await Promise.all([allItems(workspace.id), allFolders(workspace.id)]);
  if (folderId && !folders.some((f) => f.id === folderId)) notFound();
  const crumbs = breadcrumbs(folders, folderId);
  const view = items.map((i) => ({ id: i.id, folderId: i.folderId, runId: i.runId, name: i.name, kind: i.kind, starred: i.starred, repository: i.repository, source: i.source, href: itemHref(i) }));
  const recent = recentItems(items, 6).map((i) => view.find((v) => v.id === i.id)!);
  const current = crumbs.at(-1);
  return (
    <div className="mx-auto max-w-6xl">
      <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap gap-1 text-sm text-muted">
        <Link href="/app/library" className="hover:text-text" aria-current={folderId ? undefined : "page"}>Library</Link>
        {crumbs.map((c, i) => (
          <span key={c.id}> / {i === crumbs.length - 1 ? <span aria-current="page">{c.name}</span> : <Link className="hover:text-text" href={`/app/library/${c.id}`}>{c.name}</Link>}</span>
        ))}
      </nav>
      <PageHeader title={current?.name ?? "Library"} description={workspace.readOnly ? "The shared guest workspace is read-only. Duplicate any run into your own workspace after you sign up." : "Saved runs and folders. Drag to move, or use the keyboard."} />
      <LibraryView key={folderId ?? "root"} initialItems={view} initialFolders={folders} folderId={folderId} readOnly={workspace.readOnly} recent={recent} />
    </div>
  );
}
