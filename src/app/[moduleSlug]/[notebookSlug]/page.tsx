'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { db, DEFAULT_MODULE_ID, type Note } from '@/lib/db';
import type { Module, Notebook } from '@/types/workspace';
import {
  createNotebookInModule,
  getModuleAndNotebookBySlugs,
  getNotebooksByModule,
  getNotebookSlug,
  recordModuleOpen,
} from '@/lib/workspace';
import { deleteNoteWithTombstone, updateNoteSafely } from '@/lib/tombstones';
import { useSync } from '@/hooks/useSync';
import { EditorHeader } from '@/components/editor/EditorHeader';
import { EditorSidebar } from '@/components/editor/EditorSidebar';
import { Editor } from '@/components/Editor';
import type { EditorHandle, EditorSaveStatus } from '@/components/Editor';
import { EmptyState } from '@/components/ui/EmptyState';
import { renderSafeMarkdown, resolveSafeAttachments } from '@/lib/markdown';
import { LoadingStatus } from '@/components/ui/LoadingStatus';
import { DEFAULT_LIGHT_THEME_ID, THEME_PRESETS } from '@/design-system/theme';
import { useDelayedLoading } from '@/hooks/useDelayedLoading';

function escHtml(s: string): string {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function safeFileName(name: string): string {
  return (name || 'Untitled').replace(/[\\/:*?"<>|]/g, '-').trim() || 'Untitled';
}

export default function NestedEditorPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [, rawModuleSlug = '', rawNotebookSlug = ''] = pathname.split('/');
  const moduleSlug = decodeURIComponent(rawModuleSlug);
  const notebookSlug = decodeURIComponent(rawNotebookSlug);
  const loadedRoute = useRef<{ pathname: string; notebookId: string; title: string } | null>(null);

  // Core Data State
  const [module, setModule] = useState<Module | null>(null);
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [notebooksInModule, setNotebooksInModule] = useState<Notebook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSwitching, setIsSwitching] = useState(false);
  const [isCreatingNotebook, setIsCreatingNotebook] = useState(false);
  const [isNotFound, setIsNotFound] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | undefined>(undefined);
  const editorRef = useRef<EditorHandle>(null);
  const fileActionLock = useRef(false);
  const [fileAction, setFileAction] = useState<'import' | 'pdf' | null>(null);
  const [fileFeedback, setFileFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const [saveStatus, setSaveStatus] = useState<EditorSaveStatus>('saved');
  const showInitialSkeleton = useDelayedLoading(isLoading, 120);
  const showSwitchingIndicator = useDelayedLoading(isSwitching, 120);

  // Layout & Navigation State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const closeSidebar = useCallback(() => setIsSidebarOpen(false), []);

  // Reload callback for sync
  const handleSyncReload = useCallback(async () => {
    if (!module?.id) return;
    const items = await getNotebooksByModule(module.id, true);
    setNotebooksInModule(items);
    if (notebook?.id) {
      const refreshed = items.find((n) => n.id === notebook.id);
      if (refreshed) {
        setNotebook(refreshed);
      }
    }
  }, [module, notebook]);

  const {
    notifyLocalNoteChange,
    propagateDeletion,
    getConnectedPeers,
  } = useSync(handleSyncReload);

  useEffect(() => {
    if (!window.matchMedia) return;
    const viewport = window.matchMedia('(max-width: 820px)');
    const updateLayout = () => {
      setIsMobile(viewport.matches);
      setIsSidebarOpen(!viewport.matches);
    };
    updateLayout();
    viewport.addEventListener?.('change', updateLayout);
    return () => viewport.removeEventListener?.('change', updateLayout);
  }, []);

  // Load Module, Notebook, and Siblings
  useEffect(() => {
    if (loadedRoute.current?.pathname === pathname) return;

    const hasLoadedBefore = loadedRoute.current !== null;
    if (hasLoadedBefore) {
      setIsSwitching(true);
    }

    let cancelled = false;
    void (async () => {
      if (!moduleSlug || !notebookSlug) {
        setIsNotFound(true);
        setIsLoading(false);
        setIsSwitching(false);
        return;
      }

      try {
        let { module: foundModule, notebook: foundNotebook } =
          await getModuleAndNotebookBySlugs(moduleSlug, notebookSlug);

        if (!foundNotebook && !cancelled) {
          const { seedIfEmpty } = await import('@/lib/db');
          await seedIfEmpty();
          ({ module: foundModule, notebook: foundNotebook } =
            await getModuleAndNotebookBySlugs(moduleSlug, notebookSlug));
        }

        if (cancelled) return;

        if (!foundNotebook) {
          loadedRoute.current = null;
          setIsNotFound(true);
          return;
        }

        loadedRoute.current = { pathname, notebookId: foundNotebook.id, title: foundNotebook.title };
        setNotebook(foundNotebook);
        setLastSavedAt(foundNotebook.updatedAt);
        setSaveStatus('saved');
        try {
          localStorage.setItem('nb-active-id', foundNotebook.id);
        } catch {}

        const resolvedModule =
          foundModule || (await db.modules.get(foundNotebook.moduleId || DEFAULT_MODULE_ID));
        if (cancelled) return;
        setModule(resolvedModule || null);
        setIsNotFound(false);
        setIsLoading(false);
        setIsSwitching(false);

        if (resolvedModule) {
          recordModuleOpen(resolvedModule.id);
          void getNotebooksByModule(resolvedModule.id, true)
            .then((siblings) => {
              if (!cancelled) setNotebooksInModule(siblings);
            })
            .catch((err) => {
              console.error('Failed to load notebooks for editor sidebar:', err);
            });
        }
      } catch (err) {
        console.error('Failed to load notebook data:', err);
        if (!cancelled) setIsNotFound(true);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          setIsSwitching(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [moduleSlug, notebookSlug, pathname]);

  // Handle Note Content or Title Updates
  const handleUpdate = useCallback(
    async (
      patch: Partial<Pick<Note, 'title' | 'content' | 'attachments'>>,
      targetNoteId?: string
    ) => {
      const id = targetNoteId || notebook?.id;
      if (!id) return;

      const result = await updateNoteSafely(id, patch, db);
      if (result.status !== 'saved') {
        throw new Error(`Notebook save was not persisted (${result.status}).`);
      }

      try {
        notifyLocalNoteChange();
      } catch (err) {
        console.error('Notebook saved, but local sync notification failed:', err);
      }

      const route = loadedRoute.current;
      const { pathname, search, hash } = window.location;
      if (route?.notebookId === id && route.pathname === pathname) {
        if (route.title !== result.note.title) {
          const canonicalPath = `/${pathname.split('/')[1]}/${encodeURIComponent(getNotebookSlug(result.note))}`;
          if (canonicalPath !== pathname) {
            route.pathname = canonicalPath;
            // Next.js integrates this replacement with its router while keeping the editor mounted.
            window.history.replaceState(null, '', `${canonicalPath}${search}${hash}`);
          }
          route.title = result.note.title;
        }
        setNotebook(result.note);
        setLastSavedAt(result.note.updatedAt);
      }

      // Update notebook in sibling list so sidebar displays updated title and timestamp
      setNotebooksInModule((prev) =>
        prev.map((n) => (n.id === id ? result.note : n))
      );
    },
    [notebook?.id, notifyLocalNoteChange]
  );

  const handleSaveStatusChange = useCallback(
    (status: EditorSaveStatus, noteId: string) => {
      if (notebook?.id === noteId) setSaveStatus(status);
    },
    [notebook?.id]
  );

  // Handle Notebook Selection from Sidebar
  const handleSelectNotebook = useCallback(
    (selected: Notebook) => {
      const targetModSlug = module?.slug || module?.id || 'general';
      const targetNbSlug = getNotebookSlug(selected);
      router.push(`/${targetModSlug}/${targetNbSlug}`);
      if (isMobile) setIsSidebarOpen(false);
    },
    [module, isMobile, router]
  );

  // Handle New Notebook Creation
  const handleCreateNotebook = useCallback(async () => {
    if (isCreatingNotebook) return;
    setIsCreatingNotebook(true);
    try {
      const targetModuleId = module?.id || DEFAULT_MODULE_ID;
      const newNote = await createNotebookInModule(targetModuleId, { title: '' });
      notifyLocalNoteChange();

      const targetModSlug = module?.slug || module?.id || 'general';
      const targetNbSlug = getNotebookSlug(newNote);
      router.push(`/${targetModSlug}/${targetNbSlug}`);
      if (isMobile) setIsSidebarOpen(false);
    } finally {
      setIsCreatingNotebook(false);
    }
  }, [isCreatingNotebook, module, isMobile, notifyLocalNoteChange, router]);

  // Handle Notebook Deletion
  const handleDeleteNotebook = useCallback(
    async (idToDelete: string) => {
      const target = notebooksInModule.find((n) => n.id === idToDelete) || notebook;
      const title = target?.title?.trim() || 'Untitled';
      if (!confirm(`Delete "${title}"?`)) return;

      const recipients = getConnectedPeers();
      const tombstone = await deleteNoteWithTombstone(idToDelete, db, recipients);
      if (tombstone) {
        await propagateDeletion(tombstone);
      }

      // Refresh siblings
      const remaining = notebooksInModule.filter((n) => n.id !== idToDelete);
      setNotebooksInModule(remaining);

      // If deleted current notebook, navigate to another or back to module
      if (notebook?.id === idToDelete) {
        const next = remaining[0];
        const targetModSlug = module?.slug || module?.id || 'general';
        if (next) {
          router.replace(`/${targetModSlug}/${getNotebookSlug(next)}`);
        } else {
          router.replace(`/${targetModSlug}`);
        }
      }
    },
    [notebooksInModule, notebook, getConnectedPeers, propagateDeletion, module, router]
  );

  // Import Note callback
  const handleImportNote = useCallback(
    async (title: string, content: string) => {
      const targetModuleId = module?.id || DEFAULT_MODULE_ID;
      const created = await createNotebookInModule(targetModuleId, { title, content });
      notifyLocalNoteChange();
      const targetModSlug = module?.slug || module?.id || 'general';
      router.push(`/${targetModSlug}/${getNotebookSlug(created)}`);
      return created.id;
    },
    [module, notifyLocalNoteChange, router]
  );

  const handleImportFile = useCallback(async (file: File) => {
    if (fileActionLock.current) return;
    fileActionLock.current = true;
    setFileAction('import');
    setFileFeedback(null);
    try {
      await handleImportNote(file.name.replace(/\.(md|markdown|txt)$/i, ''), await file.text());
      setFileFeedback({ text: 'Notebook imported.' });
    } catch {
      setFileFeedback({ text: 'Import failed. Check the file and try again.', error: true });
    } finally {
      fileActionLock.current = false;
      setFileAction(null);
    }
  }, [handleImportNote]);

  // Export PDF
  const handleExportPdf = useCallback(async () => {
    if (!notebook || fileActionLock.current) return;
    fileActionLock.current = true;
    setFileAction('pdf');
    setFileFeedback(null);
    const el = document.createElement('div');
    try {
      const draft = editorRef.current?.getDraft() ?? notebook;
      const renderedHtml = await renderSafeMarkdown(draft.content, draft.attachments);
      const title = draft.title?.trim() || 'Untitled';
      const palette = THEME_PRESETS[DEFAULT_LIGHT_THEME_ID];
      el.style.cssText =
        `padding:40px;font-family:"Source Serif 4",serif;color:${palette.colors.ink};line-height:1.7;background:${palette.colors.bgPaper};`;
      el.innerHTML = `
        <h1 style="font-family:'Source Serif 4',serif;font-size:24px;font-weight:600;margin-bottom:8px;color:${palette.colors.accent};">${escHtml(title)}</h1>
        <hr style="border:none;border-top:1px solid ${palette.colors.border};margin-bottom:20px;">
        <div style="font-size:14px;">${renderedHtml}</div>
      `;

      el.querySelectorAll('h1,h2,h3,h4').forEach((h) => {
        (h as HTMLElement).style.cssText =
          `font-family:"Source Serif 4",serif;font-weight:700;color:${palette.colors.accent};line-height:1.3;margin-top:18px;margin-bottom:8px;`;
      });
      el.querySelectorAll('pre').forEach((p) => {
        (p as HTMLElement).style.cssText =
          `background:${palette.derived.codeBg};color:${palette.derived.codeInk};padding:14px;border-radius:10px;border:1px solid ${palette.derived.codeBg};overflow-x:auto;font-size:12px;margin-bottom:16px;`;
      });
      el.querySelectorAll('code:not(pre code)').forEach((c) => {
        (c as HTMLElement).style.cssText =
          `background:${palette.colors.hover};color:${palette.colors.ink};padding:2px 5px;border-radius:6px;font-size:.875em;font-family:"JetBrains Mono",monospace;`;
      });
      el.querySelectorAll('blockquote').forEach((b) => {
        (b as HTMLElement).style.cssText =
          `border-left:3px solid ${palette.colors.gold};padding:6px 14px;margin-bottom:16px;background:${palette.colors.hover};color:${palette.colors.inkSoft};font-style:italic;`;
      });
      el.querySelectorAll('table').forEach((t) => {
        (t as HTMLElement).style.cssText = 'width:100%;border-collapse:collapse;margin-bottom:16px;';
        t.querySelectorAll('th,td').forEach((c) => {
          (c as HTMLElement).style.cssText = `padding:8px 12px;border:1px solid ${palette.colors.border};text-align:left;font-size:13px;`;
        });
        t.querySelectorAll('th').forEach((c) => {
          (c as HTMLElement).style.cssText += `background:${palette.colors.hover};font-weight:600;`;
        });
      });
      el.querySelectorAll('img').forEach((img) => {
        (img as HTMLElement).style.cssText = 'max-width:100%;border-radius:6px;';
      });

      document.body.appendChild(el);
      if (document.fonts?.ready) await document.fonts.ready;
      await Promise.all(
        Array.from(el.querySelectorAll('img')).map(
          (img) =>
            new Promise<void>((res) => {
              if ((img as HTMLImageElement).complete) {
                res();
                return;
              }
              img.onload = () => res();
              img.onerror = () => res();
            })
        )
      );

      const html2pdf = (await import('html2pdf.js')).default;
      await html2pdf()
        .set({
          margin: [0.5, 0.5, 0.5, 0.5],
          filename: safeFileName(title) + '.pdf',
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true, letterRendering: true },
          jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' },
        })
        .from(el)
        .save();
      setFileFeedback({ text: 'PDF downloaded.' });
    } catch {
      setFileFeedback({ text: 'PDF export failed. Try again.', error: true });
    } finally {
      el.remove();
      fileActionLock.current = false;
      setFileAction(null);
    }
  }, [notebook]);

  // Export Markdown
  const handleExportMd = useCallback(() => {
    if (!notebook) return;
    const draft = editorRef.current?.getDraft() ?? notebook;
    const content = resolveSafeAttachments(draft.content, draft.attachments);
    const title = draft.title?.trim() || 'untitled';
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFileName(title) + '.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setFileFeedback({ text: 'Markdown downloaded.' });
  }, [notebook]);

  // Loading View (Anti-flash editor-shaped skeleton)
  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100dvh',
          background: 'var(--bg-app)',
        }}
      >
        {showInitialSkeleton && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div
              style={{
                height: 'var(--header-height, 56px)',
                borderBottom: '1px solid var(--border)',
                background: 'var(--bg-app)',
                padding: '0 16px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <LoadingStatus className="nb-editor-loading-status">Loading notebook…</LoadingStatus>
            </div>
            <div style={{ padding: '18px 20px', flex: 1, background: 'var(--bg-paper)' }}>
              <div className="nb-skeleton" style={{ width: 'min(340px, 85%)', height: 32, marginBottom: 16 }} />
              <div className="nb-skeleton" style={{ width: '100%', height: 34, marginBottom: 20 }} />
              <div className="nb-skeleton" style={{ width: '92%', height: 16, marginBottom: 10 }} />
              <div className="nb-skeleton" style={{ width: '78%', height: 16, marginBottom: 10 }} />
              <div className="nb-skeleton" style={{ width: '85%', height: 16 }} />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Not Found View
  if (isNotFound || !notebook) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100dvh',
          background: 'var(--bg-app)',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <EmptyState
          title="Notebook Not Found"
          description="The requested notebook could not be found or may have been deleted."
          action={{
            label: 'All Modules',
            onClick: () => router.push('/modules'),
            variant: 'primary',
          }}
          secondaryAction={{
            label: 'Go to Module',
            onClick: () => router.push(`/${moduleSlug}`),
          }}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100dvh',
        overflow: 'hidden',
        background: 'var(--bg-app)',
      }}
    >
      {/* 1. Editor Header */}
      <EditorHeader
        module={module}
        notebook={notebook}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((v) => !v)}
        onExportPdf={handleExportPdf}
        onExportMd={handleExportMd}
        onImportFile={handleImportFile}
        fileAction={fileAction}
        lastSavedAt={lastSavedAt}
        saveStatus={saveStatus}
      />

      {fileAction && (
        <LoadingStatus className="note-feedback note-file-feedback">
          {fileAction === 'pdf' ? 'Preparing PDF…' : 'Importing notebook…'}
        </LoadingStatus>
      )}
      {fileFeedback && (
        <div className={`note-feedback note-file-feedback${fileFeedback.error ? ' note-feedback-error' : ''}`}
          role={fileFeedback.error ? 'alert' : 'status'}>
          <span>{fileFeedback.text}</span>
          <button type="button" title="Dismiss message" aria-label="Dismiss message" onClick={() => setFileFeedback(null)}>×</button>
        </div>
      )}

      {/* 2. Main Content Area: Sidebar + Editor */}
      <div
        style={{
          display: 'flex',
          flex: 1,
          minHeight: 0,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Editor Sidebar */}
        <EditorSidebar
          currentModule={module}
          notebooks={notebooksInModule}
          activeNotebookId={notebook.id}
          isOpen={isSidebarOpen}
          isMobile={isMobile}
          isCreatingNotebook={isCreatingNotebook}
          onClose={closeSidebar}
          onSelectNotebook={handleSelectNotebook}
          onCreateNotebook={handleCreateNotebook}
          onDeleteNotebook={handleDeleteNotebook}
          onImportFile={handleImportFile}
          isImporting={fileAction === 'import'}
        />

        {/* Editor Workspace */}
        <main
          className="nb-page-enter"
          style={{
            flex: 1,
            minWidth: 0,
            height: '100%',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--bg-paper)',
          }}
        >
          {showSwitchingIndicator && (
            <div
              role="status"
              aria-live="polite"
              aria-label="Switching notebook"
              className="nb-switching-bar"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 2,
                background: 'var(--accent)',
                zIndex: 30,
              }}
            />
          )}
          <Editor
            ref={editorRef}
            note={notebook}
            onUpdate={handleUpdate}
            onSaveStatusChange={handleSaveStatusChange}
            onImportNote={handleImportNote}
            onExportPdf={handleExportPdf}
            onExportMd={handleExportMd}
          />
        </main>
      </div>
    </div>
  );
}
