'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Module, Notebook } from '@/types/workspace';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { TrashIcon } from '@/components/module-detail/icons';
import { Drawer } from '@/components/ui/Drawer';
import { SearchInput } from '@/components/ui/SearchInput';
import {
  ChevronLeftIcon,
  CloseIcon,
  PlusIcon,
  PinIcon,
  ImportIcon,
  MarkdownIcon,
} from './icons';

interface EditorSidebarProps {
  currentModule?: Module | null;
  notebooks: Notebook[];
  activeNotebookId: string | null;
  onSelectNotebook: (notebook: Notebook) => void;
  onCreateNotebook: () => void;
  onDeleteNotebook?: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  isMobile?: boolean;
  isCreatingNotebook?: boolean;
  onImportFile?: (file: File) => void;
  isImporting?: boolean;
}

function formatDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function EditorSidebar({
  currentModule,
  notebooks,
  activeNotebookId,
  onSelectNotebook,
  onCreateNotebook,
  onDeleteNotebook,
  isOpen,
  onClose,
  isMobile = false,
  isCreatingNotebook = false,
  onImportFile,
  isImporting = false,
}: EditorSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (isMobile) onClose();
    onImportFile?.(file);
  };

  // Filter notebooks by search query
  const filteredNotebooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notebooks;
    return notebooks.filter((n) => {
      const titleMatch = (n.title || '').toLowerCase().includes(q);
      const contentMatch = (n.content || '').toLowerCase().includes(q);
      return titleMatch || contentMatch;
    });
  }, [notebooks, searchQuery]);

  const moduleName = currentModule?.name || 'General';
  const moduleSlug = currentModule?.slug || currentModule?.id || 'general';
  const moduleColor = currentModule?.color || 'var(--accent)';

  const sidebarContent = (
    <aside className="editor-sidebar" aria-label="Notebook navigation">
      <input ref={fileInputRef} type="file" accept=".md,.markdown,.txt" onChange={handleFileChange} hidden />
      <div className="editor-sidebar-top">
        <div className="editor-sidebar-line">
          <Link href="/modules" className="editor-sidebar-back">
            <ChevronLeftIcon size={15} />
            All Modules
          </Link>
          <IconButton aria-label="Close sidebar" variant="ghost" size="sm" className="nb-touch-target" onClick={onClose}>
            <CloseIcon size={15} />
          </IconButton>
        </div>
        <div className="editor-sidebar-line">
          <Link href={`/${moduleSlug}`} title={moduleName} className="editor-sidebar-module">
            <span className="editor-module-dot" style={{ background: moduleColor }} aria-hidden="true" />
            <span>{moduleName}</span>
          </Link>
          <span className="editor-sidebar-count" aria-label={`${notebooks.length} notebooks`}>{notebooks.length}</span>
        </div>
        <div className="editor-sidebar-actions">
          <Button variant="primary" size="sm" isLoading={isCreatingNotebook} className="nb-touch-target"
            leftIcon={<PlusIcon size={15} />} onClick={onCreateNotebook}>
            New notebook
          </Button>
          {onImportFile && (
            <IconButton aria-label="Import Markdown note" variant="outline" size="sm" className="nb-touch-target"
              isLoading={isImporting} onClick={() => fileInputRef.current?.click()}>
              <ImportIcon size={15} />
            </IconButton>
          )}
        </div>
        <SearchInput aria-label="Search notebooks" placeholder="Search notebooks…" value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)} onClear={() => setSearchQuery('')} />
      </div>

      <nav className="editor-sidebar-notebooks" aria-label="Notebooks in module">
        {filteredNotebooks.length === 0 && (
          <p className="editor-sidebar-empty">
            {searchQuery.trim() ? 'No notebooks match your search.' : 'Create or import a notebook to get started.'}
          </p>
        )}
        {filteredNotebooks.map((item) => {
          const active = item.id === activeNotebookId;
          const title = item.title?.trim() || 'Untitled Notebook';
          return (
            <div className="editor-sidebar-item" data-selected={active} key={item.id}>
              <button
                type="button"
                className="editor-sidebar-select"
                aria-current={active ? 'page' : undefined}
                title={title}
                onClick={() => {
                  onSelectNotebook(item);
                  if (isMobile) onClose();
                }}
              >
                {item.isPinned ? <PinIcon size={15} aria-label="Pinned" /> : <MarkdownIcon size={15} aria-hidden="true" />}
                <span>
                  <span>{title}</span>
                  <time dateTime={item.updatedAt}>{formatDate(item.updatedAt)}</time>
                </span>
              </button>
              {onDeleteNotebook && (
                <IconButton variant="ghost" size="sm" aria-label={`Delete ${title}`} title="Delete notebook"
                  className="editor-sidebar-delete" onClick={() => onDeleteNotebook(item.id)}>
                  <TrashIcon size={14} />
                </IconButton>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );

  if (isMobile) {
    return (
      <Drawer isOpen={isOpen} onClose={onClose} side="left" label="Notebooks sidebar drawer"
        width="min(328px, 88vw)" showCloseButton={false} bodyStyle={{ padding: 0, overflow: 'hidden' }}>
        {sidebarContent}
      </Drawer>
    );
  }

  return (
    <div className="editor-sidebar-rail" data-open={isOpen} inert={!isOpen} aria-hidden={!isOpen}>
      {sidebarContent}
    </div>
  );
}
