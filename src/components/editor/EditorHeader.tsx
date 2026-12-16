'use client';

import React, { useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SpinnerIcon } from '@/components/ui/icons';
import type { Module, Notebook } from '@/types/workspace';
import type { EditorSaveStatus } from '@/components/Editor';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Dropdown, type DropdownItem } from '@/components/ui/Dropdown';
import {
  MenuIcon,
  NotebookLogo,
  MoreVerticalIcon,
  PdfIcon,
  MarkdownIcon,
  ImportIcon,
} from './icons';

interface EditorHeaderProps {
  module?: Module | null;
  notebook?: Notebook | null;
  onToggleSidebar: () => void;
  isSidebarOpen?: boolean;
  onExportPdf?: () => void;
  onExportMd?: () => void;
  onImportMd?: (title: string, content: string) => void;
  onImportFile?: (file: File) => void;
  fileAction?: 'import' | 'pdf' | null;
  lastSavedAt?: string;
  saveStatus?: EditorSaveStatus;
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = Date.now();
  const diffSec = Math.floor((now - date.getTime()) / 1000);

  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function EditorHeader({
  module,
  notebook,
  onToggleSidebar,
  isSidebarOpen = false,
  onExportPdf,
  onExportMd,
  onImportMd,
  onImportFile,
  fileAction,
  lastSavedAt,
  saveStatus = 'saved',
}: EditorHeaderProps) {
  const router = useRouter();

  const moduleSlug = module?.slug || module?.id || 'general';
  const moduleName = module?.name || 'General';
  const notebookTitle = notebook?.title?.trim() || 'Untitled Notebook';

  const inputRef = useRef<HTMLInputElement>(null);
  const openFilePicker = useCallback(() => inputRef.current?.click(), []);
  const hasFileActions = Boolean(onExportPdf || onExportMd || onImportFile || onImportMd);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (onImportFile) {
      onImportFile(file);
    } else if (onImportMd) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onImportMd(file.name.replace(/\.(md|markdown|txt)$/i, ''), reader.result);
        }
      };
      reader.readAsText(file);
    }
  };

  const exportItems: DropdownItem[] = [
    ...(onExportPdf
      ? [
          {
            id: 'export-pdf',
            label: 'Export as PDF',
            icon: <PdfIcon size={14} />,
            onClick: onExportPdf,
          },
        ]
      : []),
    ...(onExportMd
      ? [
          {
            id: 'export-md',
            label: 'Export as Markdown',
            icon: <MarkdownIcon size={14} />,
            onClick: onExportMd,
          },
        ]
      : []),
    ...(onImportFile || onImportMd
      ? [
          {
            id: 'divider-export',
            label: '',
            divider: true,
          },
          {
            id: 'import-md',
            label: 'Import Markdown (.md)',
            icon: <ImportIcon size={14} />,
            onClick: openFilePicker,
          },
        ]
      : []),
  ];

  const savedTime = formatRelativeTime(lastSavedAt);
  const statusText = saveStatus === 'error'
    ? 'Save failed'
    : saveStatus === 'saving'
      ? 'Saving…'
      : savedTime ? `Saved ${savedTime}` : 'Saved';

  return (
    <header className="editor-header">
      <input ref={inputRef} type="file" accept=".md,.markdown,.txt" onChange={handleFileChange} hidden />
      <IconButton
        aria-label={isSidebarOpen ? 'Hide sidebar' : 'Open sidebar'}
        aria-expanded={isSidebarOpen}
        onClick={onToggleSidebar}
        variant="ghost"
        className="nb-touch-target"
      >
        <MenuIcon size={19} />
      </IconButton>
      <IconButton
        aria-label="Navigate to Modules overview"
        title="Notebook Workspace (/modules)"
        variant="ghost"
        className="editor-home nb-touch-target"
        onClick={() => router.push('/modules')}
      >
        <NotebookLogo size={20} />
      </IconButton>
      <nav className="editor-breadcrumb" aria-label="Breadcrumb">
        <Link href={`/${moduleSlug}`} title={`Back to ${moduleName}`} className="editor-breadcrumb-module">{moduleName}</Link>
        <span className="editor-breadcrumb-sep" aria-hidden="true">/</span>
        <span className="editor-breadcrumb-title" aria-current="page" title={notebookTitle}>{notebookTitle}</span>
      </nav>
      <span className="editor-saved-indicator" role="status" data-status={saveStatus}>
        {saveStatus === 'saving' ? <SpinnerIcon size={13} /> : <span className="editor-status-dot" aria-hidden="true" />}
        <span className="editor-save-label" title={statusText}>{statusText}</span>
      </span>
      {hasFileActions && (
        <Dropdown
          align="right"
          trigger={
            <Button
              variant="secondary"
              size="sm"
              aria-label="Notebook actions"
              title="Notebook actions"
              className="nb-touch-target editor-file-button"
              isLoading={Boolean(fileAction)}
              leftIcon={<MoreVerticalIcon size={16} />}
            >
              <span className="export-btn-label">File</span>
            </Button>
          }
          items={exportItems}
        />
      )}
    </header>
  );
}
