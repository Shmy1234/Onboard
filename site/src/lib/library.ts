export interface FolderNode {
  readonly id: string;
  readonly parentId: string | null;
  readonly name: string;
}

export function breadcrumbs(folders: readonly FolderNode[], id: string | null): FolderNode[] {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const trail: FolderNode[] = [];
  const seen = new Set<string>();
  let current = id ? byId.get(id) : undefined;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    trail.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return trail;
}

export function canMoveFolder(folders: readonly FolderNode[], folderId: string, target: string | null): boolean {
  if (target === null) return true;
  if (target === folderId) return false;
  return !breadcrumbs(folders, target).some((f) => f.id === folderId);
}

export function cleanName(name: string): string | null {
  const trimmed = name.replace(/\s+/g, " ").trim();
  return trimmed.length >= 1 && trimmed.length <= 80 ? trimmed : null;
}
