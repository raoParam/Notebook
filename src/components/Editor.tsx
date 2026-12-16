'use client';

import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import type { Note } from '@/lib/db';
import { processImageUpload } from '@/lib/imageUpload';
import { Toolbar } from './Toolbar';
import { MarkdownPreview } from './MarkdownPreview';
import { DrawingCanvas } from './DrawingCanvas';
import { LoadingStatus } from './ui/LoadingStatus';

export interface EditorHandle {
  getDraft: () => Pick<Note, 'title' | 'content' | 'attachments'>;
}

interface EditorProps {
  ref?: React.Ref<EditorHandle>;
  note: Note;
  onUpdate: (
    patch: Partial<Pick<Note, 'title' | 'content' | 'attachments'>>,
    noteId?: string
  ) => void | Promise<void>;
  onSaveStatusChange?: (status: EditorSaveStatus, noteId: string) => void;
  onImportNote: (title: string, content: string) => void;
  onExportPdf: () => void;
  onExportMd: () => void;
}

export type EditorSaveStatus = 'saving' | 'saved' | 'error';
type MobileTab = 'write' | 'preview';
type FullScreenMode = 'none' | 'write' | 'preview';

function cleanAlt(name: string): string {
  return (name || 'image')
    .replace(/\.[^.]+$/, '')
    .replace(/[\[\]\r\n]/g, ' ')
    .trim() || 'image';
}

function uniqueLabel(
  attachments: Record<string, import('@/lib/db').AttachmentEntry>,
  name: string
): string {
  const base = cleanAlt(name);
  let label = base;
  let count = 2;
  while (attachments[label]) {
    label = `${base} ${count}`;
    count += 1;
  }
  return label;
}

export function Editor({
  ref,
  note,
  onUpdate,
  onSaveStatusChange,
  onImportNote,
  onExportPdf,
  onExportMd,
}: EditorProps) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('write');
  const [fullScreenMode, setFullScreenMode] = useState<FullScreenMode>('none');
  const [showDrawing, setShowDrawing] = useState(false);
  const [isDrawingClosing, setIsDrawingClosing] = useState(false);
  const drawingCloseTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const noteIdRef = useRef(note.id);
  const lastWrittenRef = useRef({ title: note.title, content: note.content });
  const draftRef = useRef({ title: note.title, content: note.content });
  useImperativeHandle(ref, () => ({
    getDraft: () => ({ ...draftRef.current, attachments: note.attachments }),
  }), [note.attachments]);

  const dirtyFieldsRef = useRef({ title: false, content: false });
  const pendingSaveRef = useRef<{
    noteId: string;
    version: number;
    onUpdate: EditorProps['onUpdate'];
    onSaveStatusChange?: EditorProps['onSaveStatusChange'];
  } | null>(null);
  const saveVersionRef = useRef(0);
  const onUpdateRef = useRef(onUpdate);
  const onSaveStatusChangeRef = useRef(onSaveStatusChange);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
    onSaveStatusChangeRef.current = onSaveStatusChange;
  }, [onSaveStatusChange, onUpdate]);

  const persistUpdate = useCallback(
    (
      patch: Partial<Pick<Note, 'title' | 'content' | 'attachments'>>,
      noteId: string,
      version: number,
      update = onUpdateRef.current,
      reportStatus = onSaveStatusChangeRef.current
    ) => {
      void Promise.resolve()
        .then(() => update(patch, noteId))
        .then(() => {
          if (version === saveVersionRef.current) {
            reportStatus?.('saved', noteId);
          }
        })
        .catch((err: unknown) => {
          console.error('Failed to save notebook:', err);
          if (version === saveVersionRef.current) {
            reportStatus?.('error', noteId);
          }
        });
    },
    []
  );

  const flushPendingSave = useCallback(() => {
    if (saveTimeout.current) {
      clearTimeout(saveTimeout.current);
      saveTimeout.current = null;
    }
    const pending = pendingSaveRef.current;
    const isDirty = dirtyFieldsRef.current.title || dirtyFieldsRef.current.content;
    if (!pending || !isDirty) {
      pendingSaveRef.current = null;
      return;
    }

    const snapshot = { ...draftRef.current };
    pendingSaveRef.current = null;
    dirtyFieldsRef.current = { title: false, content: false };
    lastWrittenRef.current = snapshot;
    persistUpdate(
      snapshot,
      pending.noteId,
      pending.version,
      pending.onUpdate,
      pending.onSaveStatusChange
    );
  }, [persistUpdate]);

  useEffect(() => {
    if (note.id !== noteIdRef.current) {
      flushPendingSave();
      saveVersionRef.current += 1;
      noteIdRef.current = note.id;
      dirtyFieldsRef.current = { title: false, content: false };
      lastWrittenRef.current = { title: note.title, content: note.content };
      draftRef.current = { title: note.title, content: note.content };
      setTitle(note.title);
      setContent(note.content);
      setShowDrawing(false);
      setIsDrawingClosing(false);
      if (drawingCloseTimeout.current) {
        clearTimeout(drawingCloseTimeout.current);
        drawingCloseTimeout.current = null;
      }
      setUploadError(null);
      setFullScreenMode('none');
      return;
    }

    const last = lastWrittenRef.current;
    const titleChangedFromProp = note.title !== last.title;
    const contentChangedFromProp = note.content !== last.content;

    if (titleChangedFromProp || contentChangedFromProp) {
      lastWrittenRef.current = { title: note.title, content: note.content };

      // Preserve unsaved local edits while still accepting non-dirty synced fields.
      if (titleChangedFromProp && !dirtyFieldsRef.current.title) {
        draftRef.current.title = note.title;
        setTitle(note.title);
      }
      if (contentChangedFromProp && !dirtyFieldsRef.current.content) {
        draftRef.current.content = note.content;
        setContent(note.content);
      }

      if (!dirtyFieldsRef.current.title && !dirtyFieldsRef.current.content && saveTimeout.current) {
        clearTimeout(saveTimeout.current);
        saveTimeout.current = null;
        pendingSaveRef.current = null;
      }
    }
  }, [flushPendingSave, note.id, note.title, note.content]);

  useEffect(() => {
    return () => {
      flushPendingSave();
      if (drawingCloseTimeout.current) clearTimeout(drawingCloseTimeout.current);
    };
  }, [flushPendingSave]);

  // Press ESC to exit full screen mode
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && fullScreenMode !== 'none') {
        setFullScreenMode('none');
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullScreenMode]);

  const scheduleUpdate = useCallback(
    (nextDraft: { title: string; content: string }, dirtyField: 'title' | 'content') => {
      const targetNoteId = noteIdRef.current;
      const version = ++saveVersionRef.current;
      draftRef.current = nextDraft;
      dirtyFieldsRef.current[dirtyField] = true;
      pendingSaveRef.current = {
        noteId: targetNoteId,
        version,
        onUpdate,
        onSaveStatusChange,
      };
      onSaveStatusChange?.('saving', targetNoteId);
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
      saveTimeout.current = setTimeout(() => {
        saveTimeout.current = null;
        const pending = pendingSaveRef.current;
        pendingSaveRef.current = null;
        const snapshot = { ...draftRef.current };
        dirtyFieldsRef.current = { title: false, content: false };
        lastWrittenRef.current = snapshot;
        const saveId = pending?.noteId ?? targetNoteId;
        const saveVersion = pending?.version ?? version;
        persistUpdate(
          snapshot,
          saveId,
          saveVersion,
          pending?.onUpdate,
          pending?.onSaveStatusChange
        );
      }, 350);
    },
    [onSaveStatusChange, onUpdate, persistUpdate]
  );

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const nextTitle = e.target.value.replace(/\r?\n/g, ' ');
    setTitle(nextTitle);
    scheduleUpdate({ title: nextTitle, content: draftRef.current.content }, 'title');
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextContent = e.target.value;
    setContent(nextContent);
    scheduleUpdate({ title: draftRef.current.title, content: nextContent }, 'content');
  };

  /* ── Markdown insertion helpers ── */
  const applyTextareaEdit = useCallback(
    (
      compute: (ta: HTMLTextAreaElement) => {
        next: string;
        selStart: number;
        selEnd: number;
      }
    ) => {
      const ta = taRef.current;
      if (!ta) return;
      const { next, selStart, selEnd } = compute(ta);
      setContent(next);
      ta.focus();
      requestAnimationFrame(() => {
        ta.value = next;
        ta.setSelectionRange(selStart, selEnd);
      });
      scheduleUpdate({ title: draftRef.current.title, content: next }, 'content');
    },
    [scheduleUpdate]
  );

  const insertAround = useCallback(
    (before: string, after: string, placeholder: string, selectInserted = false) => {
      applyTextareaEdit((ta) => {
        const { selectionStart: s, selectionEnd: e, value } = ta;
        const selected = value.substring(s, e) || placeholder;
        const next = value.slice(0, s) + before + selected + after + value.slice(e);
        const selStart = selectInserted ? s + before.length : s + before.length + selected.length + after.length;
        const selEnd = selectInserted ? s + before.length + selected.length : selStart;
        return { next, selStart, selEnd };
      });
    },
    [applyTextareaEdit]
  );

  function insertAtLine(prefix: string) {
    applyTextareaEdit((ta) => {
      const { selectionStart: s, value } = ta;
      const lineStart = value.lastIndexOf('\n', s - 1) + 1;
      const next = value.slice(0, lineStart) + prefix + value.slice(lineStart);
      const pos = s + prefix.length;
      return { next, selStart: pos, selEnd: pos };
    });
  }

  function insertText(text: string) {
    applyTextareaEdit((ta) => {
      const { selectionStart: s, selectionEnd: e, value } = ta;
      const before = s > 0 && value[s - 1] !== '\n' ? '\n' : '';
      const after = value[e] && value[e] !== '\n' ? '\n' : '';
      const next = value.slice(0, s) + before + text + after + value.slice(e);
      const pos = s + before.length + text.length + after.length;
      return { next, selStart: pos, selEnd: pos };
    });
  }

  function insertAttachment(rawName: string, dataUrl: string) {
    const targetNoteId = noteIdRef.current;
    const version = ++saveVersionRef.current;
    if (saveTimeout.current) {
      clearTimeout(saveTimeout.current);
      saveTimeout.current = null;
    }
    pendingSaveRef.current = null;
    const attachments = { ...note.attachments };
    const label = uniqueLabel(attachments, rawName);
    attachments[label] = {
      name: rawName,
      data: dataUrl,
      createdAt: new Date().toISOString(),
    };
    const curContent = draftRef.current.content;
    const curTitle = draftRef.current.title;
    const newContent =
      curContent + (curContent && !curContent.endsWith('\n') ? '\n' : '') + `![${label}]\n`;
    draftRef.current = { title: curTitle, content: newContent };
    dirtyFieldsRef.current = { title: false, content: false };
    lastWrittenRef.current = { title: curTitle, content: newContent };
    setContent(newContent);
    onSaveStatusChange?.('saving', targetNoteId);
    persistUpdate({ attachments, content: newContent, title: curTitle }, targetNoteId, version);
  }

  const closeDrawing = useCallback(() => {
    if (!showDrawing || isDrawingClosing) return;
    setIsDrawingClosing(true);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    drawingCloseTimeout.current = setTimeout(() => {
      drawingCloseTimeout.current = null;
      setShowDrawing(false);
      setIsDrawingClosing(false);
    }, reducedMotion ? 0 : 140);
  }, [isDrawingClosing, showDrawing]);

  const toggleDrawing = useCallback(() => {
    if (showDrawing) {
      closeDrawing();
      return;
    }
    if (drawingCloseTimeout.current) {
      clearTimeout(drawingCloseTimeout.current);
      drawingCloseTimeout.current = null;
    }
    setIsDrawingClosing(false);
    setShowDrawing(true);
  }, [closeDrawing, showDrawing]);

  async function handleImageUpload(file: File) {
    const targetNoteId = noteIdRef.current;
    setUploadError(null);
    setIsUploading(true);
    try {
      const dataUrl = await processImageUpload(file);
      if (noteIdRef.current === targetNoteId) insertAttachment(file.name, dataUrl);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not add that image. Please try another file.';
      if (noteIdRef.current === targetNoteId) setUploadError(message);
    } finally {
      setIsUploading(false);
    }
  }

  function handleDrawingInsert(dataUrl: string) {
    setUploadError(null);
    insertAttachment('drawing', dataUrl);
    closeDrawing();
  }

  function handleCommand(cmd: string) {
    if (cmd.startsWith('__import__:')) {
      const { title, content } = JSON.parse(cmd.slice('__import__:'.length));
      onImportNote(title, content);
      return;
    }
    const cmds: Record<string, () => void> = {
      bold: () => insertAround('**', '**', 'bold text'),
      italic: () => insertAround('*', '*', 'italic text'),
      strikethrough: () => insertAround('~~', '~~', 'strikethrough'),
      h1: () => insertAtLine('# '),
      h2: () => insertAtLine('## '),
      h3: () => insertAtLine('### '),
      ul: () => insertAtLine('- '),
      ol: () => insertAtLine('1. '),
      quote: () => insertAtLine('> '),
      code: () => insertAround('```\n', '\n```', 'code block'),
      link: () => insertAround('[', '](url)', 'link text', true),
      hr: () => insertText('---'),
    };
    cmds[cmd]?.();
  }

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (document.activeElement !== taRef.current) return;
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === 'b') { e.preventDefault(); insertAround('**', '**', 'bold text'); }
      if (ctrl && e.key === 'i') { e.preventDefault(); insertAround('*', '*', 'italic text'); }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [insertAround]);

  const toggleFullScreenWrite = () => {
    setFullScreenMode((prev) => (prev === 'write' ? 'none' : 'write'));
  };

  const toggleFullScreenPreview = () => {
    setFullScreenMode((prev) => (prev === 'preview' ? 'none' : 'preview'));
  };

  const isFullScreen = fullScreenMode !== 'none';

  return (
    <div className="note-editor" data-pane={mobileTab} data-fullscreen={fullScreenMode}>
      {!isFullScreen && (
        <div className="note-title-container">
          <span className="note-title-label" aria-hidden="true">Notebook title</span>
          <input
            className="note-title-input note-title-desktop"
            aria-label="Notebook title"
            value={title}
            onChange={handleTitleChange}
            placeholder="Untitled notebook"
            spellCheck={false}
            autoComplete="off"
          />
          <textarea
            aria-label="Notebook title"
            className="note-title-input note-title-mobile"
            value={title}
            onChange={handleTitleChange}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
            }}
            placeholder="Untitled notebook"
            spellCheck={false}
            autoComplete="off"
            rows={1}
          />
        </div>
      )}

      {!isFullScreen && (
        <div className="mobile-tabs" role="group" aria-label="Notebook view">
          {(['write', 'preview'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={mobileTab === tab}
              aria-controls={`notebook-${tab}`}
              onClick={() => setMobileTab(tab)}
            >
              {tab === 'write' ? 'Write' : 'Preview'}
            </button>
          ))}
          <button
            type="button"
            className="note-expand"
            aria-label="Expand current view"
            title="Expand current view"
            onClick={mobileTab === 'write' ? toggleFullScreenWrite : toggleFullScreenPreview}
          >
            <ExpandIcon />
          </button>
        </div>
      )}

      <Toolbar
        onCommand={handleCommand}
        onImageUpload={handleImageUpload}
        isUploading={isUploading}
        onToggleDrawing={toggleDrawing}
        onExportPdf={onExportPdf}
        onExportMd={onExportMd}
        onToggleFullScreenWrite={toggleFullScreenWrite}
        onToggleFullScreenPreview={toggleFullScreenPreview}
        onExitFullScreen={() => setFullScreenMode('none')}
        fullScreenMode={fullScreenMode}
      />

      {isUploading && <LoadingStatus className="note-feedback">Adding image…</LoadingStatus>}
      {uploadError && (
        <div role="alert" className="note-feedback note-feedback-error">
          <span>{uploadError}</span>
          <button type="button" onClick={() => setUploadError(null)} aria-label="Dismiss image upload error" title="Dismiss error">×</button>
        </div>
      )}
      {showDrawing && <DrawingCanvas onInsert={handleDrawingInsert} onClose={closeDrawing} isClosing={isDrawingClosing} />}

      <div className="note-panes">
        <section className="write-pane" id="notebook-write" aria-label="Write">
          {!isFullScreen && <PaneHeader title="Markdown Editor" expandLabel="Full Screen Editor" onExpand={toggleFullScreenWrite} />}
          <textarea
            ref={taRef}
            className="editor-textarea"
            aria-label="Markdown editor"
            value={content}
            onChange={handleContentChange}
            placeholder="Start writing in Markdown…"
            spellCheck={false}
          />
        </section>
        <section className="preview-pane" id="notebook-preview" aria-label="Preview">
          {!isFullScreen && <PaneHeader title="Live Preview" expandLabel="Full Screen Preview" onExpand={toggleFullScreenPreview} />}
          <MarkdownPreview note={{ ...note, content }} />
        </section>
      </div>
    </div>
  );
}

function PaneHeader({ title, expandLabel, onExpand }: { title: string; expandLabel: string; onExpand: () => void }) {
  return (
    <div className="pane-header-bar">
      <span>{title}</span>
      <button type="button" title={expandLabel} aria-label={expandLabel} onClick={onExpand}>
        <ExpandIcon />
      </button>
    </div>
  );
}

function ExpandIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
    </svg>
  );
}
