'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  lastSavedAt,
  saveStatus = 'saved',
}: EditorHeaderProps) {
  const router = useRouter();

  const moduleSlug = module?.slug || module?.id || 'general';
  const moduleName = module?.name || 'General';
  const notebookTitle = notebook?.title?.trim() || 'Untitled Notebook';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      if (typeof evt.target?.result !== 'string') return;
      const title = file.name.replace(/\.md$/i, '').replace(/\.markdown$/i, '');
      onImportMd?.(title, evt.target.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleTriggerImport = () => {
    const input = document.getElementById('editor-header-file-input') as HTMLInputElement | null;
    input?.click();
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
    ...(onImportMd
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
            onClick: handleTriggerImport,
          },
        ]
      : []),
  ];

  return (
    <header
      className="editor-header"
      style={{
        height: 'var(--header-height, 56px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-app)',
        flexShrink: 0,
        gap: 12,
        userSelect: 'none',
        zIndex: 20,
        boxSizing: 'border-box',
        width: '100%',
        maxWidth: '100vw',
      }}
    >
      <input
        id="editor-header-file-input"
        type="file"
        accept=".md,.markdown,.txt"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      {/* Left: Sidebar toggle, Logo, and Breadcrumb */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          minWidth: 0,
          flex: '1 1 auto',
        }}
      >
        {/* Sidebar Toggle Button */}
        <IconButton
          aria-label={isSidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          variant="ghost"
          size="md"
          onClick={onToggleSidebar}
        >
          <MenuIcon size={18} />
        </IconButton>

        {/* Notebook Logo (Clicking navigates to /modules) */}
        <button
          type="button"
          onClick={() => router.push('/modules')}
          title="Notebook Workspace (/modules)"
          aria-label="Navigate to Modules overview"
          className="nb-touch-target"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            background: 'none',
            border: 'none',
            padding: 4,
            cursor: 'pointer',
            color: 'var(--accent)',
            borderRadius: 'var(--radius-sm)',
            flexShrink: 0,
          }}
        >
          <NotebookLogo size={20} />
        </button>

        <span
          style={{
            color: 'var(--border)',
            fontSize: 14,
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          /
        </span>

        {/* Breadcrumb: Module Link */}
        <Link
          href={`/${moduleSlug}`}
          title={`Back to ${moduleName}`}
          className="editor-breadcrumb-module nb-touch-target"
          style={{
            fontFamily: 'var(--font)',
            fontSize: 'var(--font-size-sm, 13px)',
            fontWeight: 500,
            color: 'var(--ink-soft)',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: 160,
            flexShrink: 1,
            display: 'inline-flex',
            alignItems: 'center',
            transition: 'color 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'var(--accent)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--ink-soft)';
          }}
        >
          {moduleName}
        </Link>

        <span
          className="editor-breadcrumb-sep"
          style={{
            color: 'var(--border)',
            fontSize: 14,
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          /
        </span>

        {/* Breadcrumb: Current Notebook Title */}
        <span
          className="editor-breadcrumb-title"
          style={{
            fontFamily: 'var(--font)',
            fontSize: 'var(--font-size-sm, 13px)',
            fontWeight: 600,
            color: 'var(--ink)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: 240,
            flexShrink: 2,
          }}
        >
          {notebookTitle}
        </span>
      </div>

      {/* Right: Saved Indicator & Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexShrink: 0,
        }}
      >
        {/* Saved status text */}
        {(saveStatus !== 'saved' || lastSavedAt) && (
          <span
            className="editor-saved-indicator"
            role="status"
            aria-live="polite"
            data-status={saveStatus}
            style={{
              fontSize: 'var(--font-size-xs, 12px)',
              color: saveStatus === 'error'
                ? 'var(--danger)'
                : saveStatus === 'saving'
                ? 'var(--ink-soft)'
                : 'var(--ink-muted)',
              whiteSpace: 'nowrap',
            }}
          >
            {saveStatus === 'saving'
              ? 'Saving…'
              : saveStatus === 'error'
              ? 'Save failed'
              : `Saved ${formatRelativeTime(lastSavedAt)}`}
          </span>
        )}

        {/* Export / File Actions Dropdown Menu */}
        {exportItems.length > 0 && (
          <Dropdown
            align="right"
            trigger={
              <Button
                variant="ghost"
                size="sm"
                aria-label="Notebook actions"
                className="nb-touch-target"
                leftIcon={<MoreVerticalIcon size={16} />}
              >
                <span className="export-btn-label">Export</span>
              </Button>
            }
            items={exportItems}
          />
        )}
      </div>

      <style>{`
        @media (max-width: 640px) {
          .editor-header {
            padding: 0 10px !important;
            gap: 6px !important;
          }
          .editor-saved-indicator[data-status="saved"] {
            display: none !important;
          }
          .export-btn-label {
            display: none !important;
          }
          .editor-breadcrumb-module {
            max-width: 80px !important;
          }
          .editor-breadcrumb-title {
            max-width: 120px !important;
          }
        }
        @media (max-width: 360px) {
          .editor-breadcrumb-module {
            max-width: 64px !important;
          }
          .editor-breadcrumb-title {
            max-width: 92px !important;
          }
        }
      `}</style>
    </header>
  );
}
