'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTheme } from '@/components/ThemeProvider';
import { AppearanceSettings } from './settings/AppearanceSettings';
import { IconButton } from './ui/IconButton';
import { CloseIcon } from './ui/icons';
import { LoadingStatus } from './ui/LoadingStatus';
import { UserGuide } from './settings/UserGuide';
import { SyncSettings } from './settings/SyncSettings';
import { ThemeImportExportModal } from './settings/ThemeImportExportModal';
import type { SettingsModalProps, SettingsTab } from './settings/types';

export type { SettingsModalProps } from './settings/types';

export function SettingsModal({
  onClose,
  autoSyncEnabled = false,
  onToggleAutoSync,
  pairings,
  connectedPeerIds,
  onAddPairing,
  onRemovePairing,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const {
    themeId,
    activeColors,
    customColors,
    customThemeName,
    savedCustomThemes,
    fonts,
    selectTheme,
    startCustomizingTheme,
    updateCustomColor,
    setCustomThemeName,
    saveCustomTheme,
    deleteCustomTheme,
    resetCustomTheme,
    importThemeFromJSON,
    exportThemeToJSON,
    updateFont,
    resetFonts,
  } = useTheme();

  const requestClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    closeTimeoutRef.current = setTimeout(() => {
      closeTimeoutRef.current = null;
      onClose();
    }, prefersReduced ? 0 : 140);
  }, [isClosing, onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof dialog.showModal !== 'function') return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
  }, []);

  const handleSave = () => {
    saveCustomTheme(customThemeName);
    setNotification({
      type: 'success',
      message: `Theme "${customThemeName}" saved successfully.`,
    });
  };

  const handleExportJSON = () => {
    try {
      const { jsonString, filename } = exportThemeToJSON();
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setNotification({
        type: 'success',
        message: `Theme exported successfully as ${filename}`,
      });
    } catch {
      setNotification({
        type: 'error',
        message: 'Unable to export theme. Please try again.',
      });
    }
  };

  const processImportContent = (content: string) => {
    const res = importThemeFromJSON(content);
    if (res.success) {
      setNotification({
        type: 'success',
        message: `Theme "${res.themeName || 'Imported Theme'}" successfully imported and applied!`,
      });
      setShowImportDialog(false);
    } else {
      setNotification({
        type: 'error',
        message:
          res.error ||
          'The theme configuration could not be imported. Please verify the JSON data and try again.',
      });
      setShowImportDialog(false);
    }
  };

  const handleImportFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setShowImportDialog(false);
    setIsImporting(true);
    setNotification(null);
    try {
      processImportContent(await file.text());
    } catch {
      setNotification({ type: 'error', message: 'Could not read the selected theme file.' });
    } finally {
      setIsImporting(false);
    }
  };

  const handleApplyPastedJSON = (pastedJson: string) => {
    if (!pastedJson.trim()) {
      setNotification({
        type: 'error',
        message: 'The pasted JSON content is empty. Please paste a valid theme configuration.',
      });
      return;
    }
    processImportContent(pastedJson);
  };

  return (
    <dialog
      ref={dialogRef}
      className="settings-modal-card"
      aria-labelledby="notebook-settings-title"
      data-closing={isClosing}
      onClick={(event) => {
        if (event.target === event.currentTarget && !showImportDialog) requestClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (showImportDialog) setShowImportDialog(false);
        else requestClose();
      }}
    >
      <div className="settings-modal-frame">
        <input type="file" ref={fileInputRef} accept=".json,application/json" onChange={handleImportFileChange} hidden />

        <header className="settings-modal-header">
          <h2 id="notebook-settings-title">Settings &amp; Themes</h2>
          <IconButton aria-label="Close Settings" onClick={requestClose} variant="ghost" className="nb-touch-target">
            <CloseIcon size={17} />
          </IconButton>
        </header>

        {isImporting && <LoadingStatus className="note-feedback">Importing theme…</LoadingStatus>}
        {notification && (
          <div className={`note-feedback${notification.type === 'error' ? ' note-feedback-error' : ''}`}
            role={notification.type === 'error' ? 'alert' : 'status'}>
            <span>{notification.message}</span>
            <button type="button" aria-label="Dismiss notification" title="Dismiss notification" onClick={() => setNotification(null)}>×</button>
          </div>
        )}

        <div className="settings-modal-body">
          <nav className="settings-nav-tabs" aria-label="Settings sections">
            {([['appearance', 'Appearance'], ['sync', 'Sync'], ['help', 'User guide']] as const).map(([id, label]) => (
              <button type="button" key={id} aria-current={activeTab === id ? 'page' : undefined}
                onClick={() => setActiveTab(id)}>
                {label}
              </button>
            ))}
          </nav>

          <div className="settings-content-area" key={activeTab}>
            {activeTab === 'appearance' && (
              <AppearanceSettings
                themeId={themeId}
                activeColors={activeColors}
                customColors={customColors}
                customThemeName={customThemeName}
                savedCustomThemes={savedCustomThemes}
                fonts={fonts}
                onSelectTheme={(id) => {
                  selectTheme(id);
                  setNotification(null);
                }}
                onStartCustomizingTheme={startCustomizingTheme}
                onUpdateCustomColor={updateCustomColor}
                onCustomThemeNameChange={setCustomThemeName}
                onDeleteCustomTheme={(id, name) => {
                  if (!window.confirm(`Delete theme "${name}"?`)) return;
                  deleteCustomTheme(id);
                  setNotification({ type: 'success', message: `Deleted theme "${name}".` });
                }}
                onResetCustomTheme={resetCustomTheme}
                onOpenImportDialog={() => setShowImportDialog(true)}
                onExportJSON={handleExportJSON}
                onUpdateFont={updateFont}
                onResetFonts={() => {
                  resetFonts();
                  setNotification({ type: 'success', message: 'Fonts reset to defaults.' });
                }}
                onSaveTheme={handleSave}
              />
            )}
            {activeTab === 'sync' && (
              <SyncSettings
                autoSyncEnabled={autoSyncEnabled}
                onToggleAutoSync={onToggleAutoSync}
                onNotify={setNotification}
                pairings={pairings}
                connectedPeerIds={connectedPeerIds}
                onAddPairing={onAddPairing}
                onRemovePairing={onRemovePairing}
              />
            )}
            {activeTab === 'help' && <UserGuide />}
          </div>
        </div>

        <ThemeImportExportModal
          isOpen={showImportDialog}
          onClose={() => setShowImportDialog(false)}
          onSelectFile={() => fileInputRef.current?.click()}
          onApplyPastedJSON={handleApplyPastedJSON}
        />
      </div>
    </dialog>
  );
}
