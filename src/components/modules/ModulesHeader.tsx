'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { ArrowLeftIcon, PlusIcon, FolderIcon, SettingsIcon } from './icons';

export interface ModulesHeaderProps {
  totalModules: number;
  onNewModule: () => void;
  onOpenSettings?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export function ModulesHeader({
  totalModules,
  onNewModule,
  onOpenSettings,
  className = '',
  style,
}: ModulesHeaderProps) {
  return (
    <header
      className={`modules-header ${className}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 'var(--header-height, 56px)',
        minHeight: 'var(--header-height, 56px)',
        padding: '0 20px',
        background: 'var(--bg-paper)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: 0,
        zIndex: 20,
        gap: 12,
        ...style,
      }}
    >
      {/* Left: Brand / Title / Count badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <Link
          href="/"
          className="nb-touch-target"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            textDecoration: 'none',
            color: 'inherit',
            flexShrink: 0,
          }}
          title="Return to Editor"
          aria-label="Return to Editor"
        >
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 'var(--radius-control)',
              background: 'var(--color-additional-tint)',
              color: 'var(--color-additional-ink)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FolderIcon size={16} />
          </div>
          <span
            className="modules-header-brand-text"
            style={{
              fontFamily: 'var(--serif-font)',
              fontWeight: 700,
              fontSize: 'var(--font-size-lg, 17px)',
              color: 'var(--ink)',
              letterSpacing: '-0.01em',
            }}
          >
            Notebook
          </span>
        </Link>

        <span
          className="modules-header-separator"
          style={{
            color: 'var(--ink-muted)',
            userSelect: 'none',
            fontSize: '14px',
            flexShrink: 0,
          }}
        >
          /
        </span>

        <span
          className="modules-header-title"
          style={{
            fontFamily: 'var(--font)',
            fontWeight: 600,
            fontSize: 'var(--font-size-base, 15px)',
            color: 'var(--ink-soft)',
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          Modules
        </span>

        <span
          className="modules-header-count-badge"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '2px 8px',
            borderRadius: '9999px',
            fontSize: 'var(--font-size-xs, 12px)',
            fontWeight: 500,
            background: 'var(--bg-sidebar)',
            color: 'var(--ink-muted)',
            border: '1px solid var(--border)',
            flexShrink: 0,
          }}
        >
          {totalModules} {totalModules === 1 ? 'module' : 'modules'}
        </span>
      </div>

      {/* Right: Actions */}
      <div className="modules-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {onOpenSettings && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<SettingsIcon size={15} />}
            onClick={onOpenSettings}
            title="Settings & Themes"
            aria-label="Settings & Themes"
            className="nb-touch-target"
          >
            <span className="modules-header-btn-text">Settings</span>
          </Button>
        )}

        <Link href="/" className="modules-header-back" style={{ textDecoration: 'none' }}>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<ArrowLeftIcon size={14} />}
            aria-label="Back to Editor"
            title="Back to Editor"
            className="nb-touch-target"
          >
            <span className="modules-header-btn-text">Back to Editor</span>
          </Button>
        </Link>

        <Button
          variant="primary"
          size="sm"
          leftIcon={<PlusIcon size={15} />}
          onClick={onNewModule}
          className="modules-header-new nb-touch-target"
        >
          New Module
        </Button>
      </div>

      <style>{`
        @media (max-width: 640px) {
          .modules-header {
            padding: 0 12px !important;
            gap: 8px !important;
            white-space: nowrap;
          }
          .modules-header-count-badge,
          .modules-header-back,
          .modules-header-brand-text,
          .modules-header-separator,
          .modules-header-btn-text {
            display: none !important;
          }
          .modules-header-actions {
            gap: 6px !important;
          }
          .modules-header-new {
            min-height: 44px !important;
          }
        }
        @media (max-width: 360px) {
          .modules-header {
            padding: 0 10px !important;
            gap: 6px !important;
          }
          .modules-header-title {
            font-size: 14px !important;
          }
          .modules-header-actions {
            gap: 4px !important;
          }
          .modules-header-new {
            padding: 0 8px !important;
            font-size: 12px !important;
          }
        }
      `}</style>
    </header>
  );
}
