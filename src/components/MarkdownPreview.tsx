'use client';

import React, { useEffect, useState } from 'react';
import type { Note } from '@/lib/db';
import { renderSafeMarkdown } from '@/lib/markdown';

interface MarkdownPreviewProps {
  note: Note;
}

export function MarkdownPreview({ note }: MarkdownPreviewProps) {
  const [result, setResult] = useState<{ noteId: string; html: string; error?: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    renderSafeMarkdown(note.content, note.attachments).then(
      (html) => { if (!cancelled) setResult({ noteId: note.id, html }); },
      () => { if (!cancelled) setResult({ noteId: note.id, html: '', error: true }); },
    );
    return () => { cancelled = true; };
  }, [note.content, note.attachments, note.id]);

  const preview = result?.noteId === note.id ? result : null;

  if (!preview && note.content.trim()) {
    return (
      <div className="notebook-preview-scroll notebook-preview-loading" role="status" aria-label="Rendering preview">
        <div className="nb-skeleton" aria-hidden="true" />
        <div className="nb-skeleton" aria-hidden="true" />
        <div className="nb-skeleton" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="notebook-preview-scroll">
      {preview?.html ? (
        <div className="prose-notebook" dangerouslySetInnerHTML={{ __html: preview.html }} />
      ) : (
        <p className="notebook-preview-message" role={preview?.error ? 'alert' : undefined}>
          {preview?.error ? 'The preview could not be rendered.' : 'Formatted text will appear here as you write.'}
        </p>
      )}
    </div>
  );
}
