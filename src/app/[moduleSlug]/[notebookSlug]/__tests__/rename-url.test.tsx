// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { createModule, createNotebookInModule } from '@/lib/workspace';
import type { Notebook } from '@/types/workspace';
import NestedEditorPage from '../page';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('next/navigation', () => ({
  useRouter: () => ({}),
  usePathname: () => window.location.pathname,
}));
vi.mock('@/hooks/useSync', () => ({
  useSync: () => ({ notifyLocalNoteChange: vi.fn() }),
}));
vi.mock('@/components/editor/EditorHeader', () => ({ EditorHeader: () => null }));
vi.mock('@/components/editor/EditorSidebar', () => ({ EditorSidebar: () => null }));
vi.mock('@/components/MarkdownPreview', () => ({ MarkdownPreview: () => null }));
vi.mock('@/components/DrawingCanvas', () => ({ DrawingCanvas: () => null }));

function editField(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!;
  setter.call(field, value);
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

it('replaces the editor URL after autosave and reopens the same notebook from the new URL', async () => {
  const mod = await createModule({ name: 'Rename Lab' });
  const existing = await createNotebookInModule(mod.id, { title: 'Final Draft', content: 'Other notebook' });
  const notebook = await createNotebookInModule(mod.id, { title: 'Early Draft', content: 'Original body' });
  window.history.replaceState(null, '', '/rename-lab/early-draft?source=module#draft');
  const historyLength = window.history.length;
  const container = document.createElement('div');
  document.body.appendChild(container);
  let root = createRoot(container);

  const getTitle = () => container.querySelector<HTMLInputElement>('input.note-title-input');
  const getBody = () => container.querySelector<HTMLTextAreaElement>('.write-pane textarea');
  const waitForEditor = (check: () => void) => vi.waitFor(async () => {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    check();
  });

  try {
    await act(async () => root.render(<NestedEditorPage />));
    await waitForEditor(() => expect(getTitle()?.value).toBe('Early Draft'));
    const title = getTitle()!;
    const body = getBody()!;

    await act(async () => {
      editField(title, 'Final Draft');
      editField(body, 'Unsaved body from the editor');
    });
    expect(window.location.pathname).toBe('/rename-lab/early-draft');
    await waitForEditor(() => expect(window.location.pathname).toBe('/rename-lab/final-draft-1'));
    expect(window.location.search).toBe('?source=module');
    expect(window.location.hash).toBe('#draft');
    expect(window.history.length).toBe(historyLength);
    expect(getTitle()).toBe(title);
    expect(getBody()).toBe(body);
    expect(body.value).toBe('Unsaved body from the editor');

    await act(async () => root.unmount());
    root = createRoot(container);
    await act(async () => root.render(<NestedEditorPage />));
    await waitForEditor(() => expect(getTitle()?.value).toBe('Final Draft'));
    expect(getBody()?.value).toBe('Unsaved body from the editor');
    expect(localStorage.getItem('nb-active-id')).toBe(notebook.id);
    expect((await db.notes.get(existing.id))?.content).toBe('Other notebook');
  } finally {
    await act(async () => root.unmount());
    container.remove();
    localStorage.clear();
    await db.delete();
  }
});

it('renders a fully loaded notebook while sidebar siblings are still loading', async () => {
  await db.open();
  const mod = await createModule({ name: 'Fast Route' });
  const notebook = await createNotebookInModule(mod.id, {
    title: 'Ready Immediately',
    content: 'Complete note content',
  });
  const workspace = await import('@/lib/workspace');
  let resolveSiblings!: (notes: Notebook[]) => void;
  let siblingsLoaded = false;
  const siblingsPromise = new Promise<Notebook[]>((resolve) => {
    resolveSiblings = (notes) => {
      siblingsLoaded = true;
      resolve(notes);
    };
  });
  const loadSiblings = vi
    .spyOn(workspace, 'getNotebooksByModule')
    .mockReturnValue(siblingsPromise);
  window.history.replaceState(null, '', `/${mod.slug}/${notebook.id}`);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const startedAt = performance.now();

  try {
    await act(async () => root.render(<NestedEditorPage />));
    await vi.waitFor(async () => {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
      expect(container.querySelector<HTMLInputElement>('input.note-title-input')?.value).toBe(
        'Ready Immediately'
      );
    });

    expect(performance.now() - startedAt).toBeLessThan(400);
    expect(loadSiblings).toHaveBeenCalledOnce();
    expect(siblingsLoaded).toBe(false);
  } finally {
    resolveSiblings([notebook]);
    await act(async () => {
      await siblingsPromise;
      root.unmount();
    });
    container.remove();
    loadSiblings.mockRestore();
    localStorage.clear();
    await db.delete();
  }
});
