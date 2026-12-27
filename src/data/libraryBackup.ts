import { type Library } from './library';

const FORMAT = 'open-math-index.library';
const VERSION = 1;
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

// Explicit allowlist: do not serialize methods, preference flags or other UI state.
export function libraryBackup({ names, searches, notes }: Library) {
  return JSON.stringify({ format: FORMAT, version: VERSION, names, searches, notes });
}

function validList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(v => typeof v === 'string' && v.trim().length > 0);
}

/** Private backup files are distinct from public JSON exports of repository data. */
export function readBackup(text: string): Library {
  const data = JSON.parse(text.replace(/^\uFEFF/, ''));
  if (data?.format !== FORMAT || data?.version !== VERSION || !validList(data.names) || !validList(data.searches)
    || !data.notes || typeof data.notes !== 'object' || Array.isArray(data.notes)) {
    throw new Error('Invalid library backup');
  }
  const names = new Set<string>(data.names.map((n: string) => n.toLowerCase()));
  const notes: [string, string][] = [];
  const seen = new Set<string>();
  for (const [name, text] of Object.entries(data.notes)) {
    const key = name.toLowerCase();
    if (!names.has(key) || seen.has(key) || typeof text !== 'string' || text.length > 1000) {
      throw new Error('Invalid library note');
    }
    seen.add(key);
    if (text) notes.push([key, text]);
  }
  return { names: [...names], searches: [...new Set<string>(data.searches)], notes: Object.fromEntries(notes) };
}

/** Preserve local ordering, all existing notes and bookmarks absent from this snapshot. */
export function mergeLibrary(local: Library, incoming: Library) {
  const names = [...new Set([...local.names, ...incoming.names])];
  const searches = [...new Set([...local.searches, ...incoming.searches])];
  const additions: [string, string][] = [];
  const conflicts: string[] = [];
  for (const [name, note] of Object.entries(incoming.notes)) {
    if (!note) continue;
    const existing = Object.hasOwn(local.notes, name) ? local.notes[name] : '';
    if (!existing) additions.push([name, note]);
    else if (note !== existing) conflicts.push(name);
  }
  const notes = { ...local.notes, ...Object.fromEntries(additions) };
  return {
    merged: { names, searches, notes },
    toolsAdded: names.length - local.names.length,
    searchesAdded: searches.length - local.searches.length,
    notesAdded: additions.length,
    conflicts,
  };
}
