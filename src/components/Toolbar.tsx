'use client';

import React, { useRef } from 'react';

export interface ToolbarProps {
  onCommand: (cmd: string) => void;
  onImageUpload: (file: File) => void;
  onToggleDrawing: () => void;
  onExportPdf?: () => void;
  onExportMd?: () => void;
  onToggleFullScreenWrite?: () => void;
  onToggleFullScreenPreview?: () => void;
  onExitFullScreen?: () => void;
  fullScreenMode?: 'none' | 'write' | 'preview';
}

interface ToolItem {
  cmd: string;
  title: string;
  label?: string;
  icon?: React.ReactNode;
  style?: React.CSSProperties;
}

type ToolEntry = ToolItem | { sep: true };

const TOOLS: readonly ToolEntry[] = [
  { cmd: 'bold',          label: 'B',    title: 'Bold (Ctrl+B)',        style: { fontWeight: 700, fontSize: 14 } },
  { cmd: 'italic',        label: 'I',    title: 'Italic (Ctrl+I)',      style: { fontStyle: 'italic', fontSize: 14 } },
  { cmd: 'strikethrough', label: 'S',    title: 'Strikethrough',        style: { textDecoration: 'line-through', fontSize: 13 } },
  { sep: true },
  { cmd: 'h1',            label: 'H1',   title: 'Heading 1',            style: { fontWeight: 700, fontSize: 12.5 } },
  { cmd: 'h2',            label: 'H2',   title: 'Heading 2',            style: { fontWeight: 700, fontSize: 12.5 } },
  { cmd: 'h3',            label: 'H3',   title: 'Heading 3',            style: { fontWeight: 700, fontSize: 12.5 } },
  { sep: true },
  {
    cmd: 'ul',
    title: 'Bullet List',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <line x1="9" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="9" y1="18" x2="21" y2="18"/>
        <circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/>
      </svg>
    ),
  },
  {
    cmd: 'ol',
    title: 'Numbered List',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/>
        <path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>
      </svg>
    ),
  },
  { sep: true },
  {
    cmd: 'quote',
    title: 'Blockquote',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>
        <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>
      </svg>
    ),
  },
  { cmd: 'code', label: '</>', title: 'Code Block', style: { fontFamily: 'var(--mono-font)', fontSize: 12 } },
  { sep: true },
  {
    cmd: 'link',
    title: 'Insert Link',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
      </svg>
    ),
  },
  {
    cmd: 'hr',
    title: 'Horizontal Rule',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <line x1="3" y1="12" x2="21" y2="12"/>
      </svg>
    ),
  },
] as const;

export function Toolbar({
  onCommand,
  onImageUpload,
  onToggleDrawing,
  onToggleFullScreenWrite,
  onToggleFullScreenPreview,
  onExitFullScreen,
  fullScreenMode = 'none',
}: ToolbarProps) {
  const imgRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onImageUpload(file);
  };

  return (
    <div
      className="editor-toolbar"
      role="toolbar"
      aria-label="Editor formatting toolbar"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 2,
        padding: '5px 10px',
        background: 'var(--bg-app)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
        flexWrap: 'nowrap',
        overflowX: 'auto',
        overflowY: 'hidden',
        WebkitOverflowScrolling: 'touch',
        scrollbarWidth: 'none',
        width: '100%',
        maxWidth: '100vw',
        boxSizing: 'border-box',
      }}
    >
      <input
        ref={imgRef}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        onChange={handleImageChange}
        style={{ display: 'none' }}
      />

      {/* Formatting Tools — Left-aligned and continuously accessible on desktop and mobile */}
      {TOOLS.map((item, idx) => {
        if ('sep' in item) {
          return (
            <div
              key={`sep-${idx}`}
              aria-hidden="true"
              style={{
                width: 1,
                height: 16,
                background: 'var(--border)',
                margin: '0 4px',
                flexShrink: 0,
              }}
            />
          );
        }

        return (
          <button
            key={item.cmd}
            type="button"
            onClick={() => onCommand(item.cmd)}
            title={item.title}
            aria-label={item.title}
            style={{
              ...toolBtnStyle,
              ...('style' in item ? item.style : { fontSize: 13 }),
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--hover)';
              e.currentTarget.style.color = 'var(--ink)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'none';
              e.currentTarget.style.color = 'var(--ink-soft)';
            }}
          >
            {'icon' in item ? item.icon : item.label}
          </button>
        );
      })}

      <div
        aria-hidden="true"
        style={{
          width: 1,
          height: 16,
          background: 'var(--border)',
          margin: '0 4px',
          flexShrink: 0,
        }}
      />

      {/* Attachment & Drawing buttons */}
      <button
        type="button"
        onClick={() => imgRef.current?.click()}
        title="Attach Image"
        aria-label="Attach Image"
        style={toolBtnStyle}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--hover)';
          e.currentTarget.style.color = 'var(--ink)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'none';
          e.currentTarget.style.color = 'var(--ink-soft)';
        }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21 15 16 10 5 21"/>
        </svg>
      </button>

      <button
        type="button"
        onClick={onToggleDrawing}
        title="Draw / Canvas"
        aria-label="Draw / Canvas"
        style={toolBtnStyle}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--hover)';
          e.currentTarget.style.color = 'var(--ink)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'none';
          e.currentTarget.style.color = 'var(--ink-soft)';
        }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 19l7-7 3 3-7 7-3-3z"/>
          <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>
          <path d="M2 2l7.586 7.586"/>
          <circle cx="11" cy="11" r="2"/>
        </svg>
      </button>

      {/* Fullscreen icons */}
      {onToggleFullScreenWrite && (
        <button
          type="button"
          onClick={onToggleFullScreenWrite}
          title={fullScreenMode === 'write' ? 'Exit Full Screen Write' : 'Full Screen Editor'}
          aria-label="Full Screen Editor"
          style={{
            ...toolBtnStyle,
            background: fullScreenMode === 'write' ? 'var(--hover)' : 'none',
            color: fullScreenMode === 'write' ? 'var(--accent)' : 'var(--ink-soft)',
          }}
          onMouseEnter={(e) => {
            if (fullScreenMode !== 'write') {
              e.currentTarget.style.background = 'var(--hover)';
              e.currentTarget.style.color = 'var(--ink)';
            }
          }}
          onMouseLeave={(e) => {
            if (fullScreenMode !== 'write') {
              e.currentTarget.style.background = 'none';
              e.currentTarget.style.color = 'var(--ink-soft)';
            }
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
        </button>
      )}

      {onToggleFullScreenPreview && (
        <button
          type="button"
          onClick={onToggleFullScreenPreview}
          title={fullScreenMode === 'preview' ? 'Exit Full Screen Preview' : 'Full Screen Preview'}
          aria-label="Full Screen Preview"
          style={{
            ...toolBtnStyle,
            background: fullScreenMode === 'preview' ? 'var(--hover)' : 'none',
            color: fullScreenMode === 'preview' ? 'var(--accent)' : 'var(--ink-soft)',
          }}
          onMouseEnter={(e) => {
            if (fullScreenMode !== 'preview') {
              e.currentTarget.style.background = 'var(--hover)';
              e.currentTarget.style.color = 'var(--ink)';
            }
          }}
          onMouseLeave={(e) => {
            if (fullScreenMode !== 'preview') {
              e.currentTarget.style.background = 'none';
              e.currentTarget.style.color = 'var(--ink-soft)';
            }
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      )}

      {/* Clean Close Fullscreen Button when active */}
      {fullScreenMode !== 'none' && onExitFullScreen && (
        <button
          type="button"
          onClick={onExitFullScreen}
          title="Close Full Screen"
          aria-label="Close Full Screen"
          style={{
            padding: '5px 8px',
            background: 'var(--danger)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: 6,
            flexShrink: 0,
            height: 30,
            transition: 'opacity 0.15s',
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}

      {/* Responsive toolbar styles: hide scrollbar, smooth touch scroll */}
      <style>{`
        .editor-toolbar::-webkit-scrollbar {
          display: none;
        }
        @media (max-width: 820px) {
          .editor-toolbar {
            padding: 4px 8px !important;
            gap: 2px !important;
          }
          .editor-toolbar button {
            min-width: 36px !important;
            height: 36px !important;
            padding: 6px 8px !important;
          }
        }
      `}</style>
    </div>
  );
}

const toolBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  borderRadius: 'var(--radius-sm)',
  cursor: 'pointer',
  padding: '4px 7px',
  fontWeight: 600,
  color: 'var(--ink-soft)',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 28,
  height: 28,
  flexShrink: 0,
  transition: 'background 0.12s, color 0.12s',
};
