import type { Table } from 'dexie';
import { DEFAULT_MODULE_ID, type Notebook } from '@/types/workspace';

export function slugify(text: string): string {
  if (!text) return 'module';
  const slug = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'module';
}

export function disambiguateSlug(base: string, isTaken: (slug: string) => boolean): string {
  let candidate = base;
  for (let suffix = 1; isTaken(candidate); suffix++) {
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}

export function getNotebookSlug(notebook: Notebook): string {
  if (notebook.slug?.trim()) return slugify(notebook.slug);
  if (notebook.title?.trim()) return slugify(notebook.title);
  return notebook.id;
}

// Call inside the transaction that writes the notebook so concurrent renames
// cannot reserve the same slug.
export async function getAvailableNotebookSlug(
  notes: Table<Notebook, string>,
  notebook: Notebook,
  title: string
): Promise<string | undefined> {
  if (!title.trim()) return undefined;
  const moduleId = notebook.moduleId?.trim() || DEFAULT_MODULE_ID;
  const taken = new Set<string>();
  for (const other of await notes.toArray()) {
    if (other.id === notebook.id) continue;
    taken.add(other.id);
    if ((other.moduleId?.trim() || DEFAULT_MODULE_ID) === moduleId) {
      taken.add(getNotebookSlug(other));
    }
  }
  return disambiguateSlug(slugify(title), (slug) => taken.has(slug));
}
