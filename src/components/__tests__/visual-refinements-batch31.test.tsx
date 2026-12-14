// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PAPER_COLORS, INK_COLORS, THEME_PRESETS } from '@/design-system/theme';
import { EditorSidebar } from '@/components/editor/EditorSidebar';
import { ModulesHeader } from '@/components/modules/ModulesHeader';
import { ModuleHeader } from '@/components/module-detail/ModuleHeader';
import { SyncSettings } from '@/components/settings/SyncSettings';
import { Toolbar } from '@/components/Toolbar';
import { EditorHeader } from '@/components/editor/EditorHeader';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

describe('Hydrogen 4 Visual Refinement (Batch 3.1) — Palettes', () => {
  it('defines the Paper Warm Butter palette matching requirements', () => {
    expect(PAPER_COLORS.bgApp).toBe('#FBF7E9');
    expect(PAPER_COLORS.bgPaper).toBe('#FFFCF4');
    expect(PAPER_COLORS.bgSidebar).toBe('#F0EBDD');
    expect(PAPER_COLORS.ink).toBe('#29251F');
    expect(PAPER_COLORS.inkSoft).toBe('#625B4E');
    expect(PAPER_COLORS.border).toBe('#DED6C4');
    expect(PAPER_COLORS.accent).toBe('#B96F4D');

    expect(THEME_PRESETS.paper.colors).toEqual(PAPER_COLORS);
    expect(THEME_PRESETS.paper.isDark).toBe(false);
  });

  it('defines the Ink Neutral Near Black palette matching requirements', () => {
    expect(INK_COLORS.bgApp).toBe('#101010');
    expect(INK_COLORS.bgPaper).toBe('#191919');
    expect(INK_COLORS.bgSidebar).toBe('#202020');
    expect(INK_COLORS.ink).toBe('#F4F0E8');
    expect(INK_COLORS.inkSoft).toBe('#B5AEA3');
    expect(INK_COLORS.border).toBe('#343434');
    expect(INK_COLORS.accent).toBe('#C47755');

    expect(THEME_PRESETS.ink.colors).toEqual(INK_COLORS);
    expect(THEME_PRESETS.ink.isDark).toBe(true);
  });
});

describe('Hydrogen 4 Visual Refinement (Batch 3.1) — Component Tests', () => {
  const roots: Array<{ unmount: () => Promise<void> }> = [];

  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(async () => {
    while (roots.length > 0) {
      const item = roots.pop();
      if (item) await item.unmount();
    }
    vi.restoreAllMocks();
  });

  async function renderElement(element: React.ReactElement) {
    const container = document.createElement('div');
    document.body.appendChild(container);
    let root!: Root;
    await act(async () => {
      root = createRoot(container);
      root.render(element);
    });
    roots.push({
      unmount: async () => {
        await act(async () => {
          root.unmount();
        });
        container.remove();
      },
    });
    return container;
  }

  describe('Settings Relocation', () => {
    it('does NOT render Settings & Sync inside EditorSidebar', async () => {
      const container = await renderElement(
        <EditorSidebar
          notebooks={[]}
          activeNotebookId={null}
          onSelectNotebook={vi.fn()}
          onCreateNotebook={vi.fn()}
          isOpen={true}
          onClose={vi.fn()}
        />
      );

      expect(container.textContent).not.toContain('Settings & Sync');
      expect(container.textContent).not.toContain('Settings');
    });

    it('renders Settings button in ModulesHeader and triggers callback', async () => {
      const handleOpenSettings = vi.fn();
      const container = await renderElement(
        <ModulesHeader
          totalModules={3}
          onNewModule={vi.fn()}
          onOpenSettings={handleOpenSettings}
        />
      );

      const buttons = Array.from(container.querySelectorAll('button'));
      const settingsBtn = buttons.find(b => b.getAttribute('aria-label')?.includes('Settings') || b.textContent?.includes('Settings'));
      expect(settingsBtn).toBeTruthy();

      await act(async () => {
        settingsBtn!.click();
      });
      expect(handleOpenSettings).toHaveBeenCalledTimes(1);
    });

    it('renders Settings button in ModuleHeader and triggers callback', async () => {
      const handleOpenSettings = vi.fn();
      const mockModule = {
        id: 'mod-1',
        name: 'Computer Science',
        slug: 'computer-science',
        order: 0,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };

      const container = await renderElement(
        <ModuleHeader
          module={mockModule}
          notebookCount={5}
          onNewNotebook={vi.fn()}
          onOpenSettings={handleOpenSettings}
        />
      );

      const buttons = Array.from(container.querySelectorAll('button'));
      const settingsBtn = buttons.find(b => b.getAttribute('aria-label')?.includes('Settings') || b.textContent?.includes('Settings'));
      expect(settingsBtn).toBeTruthy();

      await act(async () => {
        settingsBtn!.click();
      });
      expect(handleOpenSettings).toHaveBeenCalledTimes(1);
    });

    it('exposes Device Pairing (P2P) in SyncSettings with Pair New Device action', async () => {
      const container = await renderElement(
        <SyncSettings
          autoSyncEnabled={false}
          onToggleAutoSync={vi.fn()}
          onNotify={vi.fn()}
          pairings={[]}
        />
      );

      expect(container.textContent).toContain('Device Pairing (P2P)');
      const buttons = Array.from(container.querySelectorAll('button'));
      const pairBtn = buttons.find(b => b.textContent?.includes('Pair New Device'));
      expect(pairBtn).toBeTruthy();
    });
  });

  describe('Export & Mobile Toolbar', () => {
    it('does NOT render duplicate Import, .md, or PDF buttons in Toolbar', async () => {
      const container = await renderElement(
        <Toolbar
          onCommand={vi.fn()}
          onImageUpload={vi.fn()}
          onToggleDrawing={vi.fn()}
        />
      );

      const buttons = Array.from(container.querySelectorAll('button'));
      const titles = buttons.map(b => b.getAttribute('title') || '');
      expect(titles.some(t => /import \.md/i.test(t))).toBe(false);
      expect(titles.some(t => /download as \.md/i.test(t))).toBe(false);
      expect(titles.some(t => /export as pdf/i.test(t))).toBe(false);
      expect(titles.some(t => /more tools/i.test(t))).toBe(false);
      expect(container.textContent).not.toContain('Tools');
    });

    it('renders formatting controls directly in Toolbar and handles clicks', async () => {
      const handleCommand = vi.fn();
      const container = await renderElement(
        <Toolbar
          onCommand={handleCommand}
          onImageUpload={vi.fn()}
          onToggleDrawing={vi.fn()}
        />
      );

      const buttons = Array.from(container.querySelectorAll('button'));
      const boldBtn = buttons.find(b => b.getAttribute('title')?.includes('Bold'));
      expect(boldBtn).toBeTruthy();

      await act(async () => {
        boldBtn!.click();
      });
      expect(handleCommand).toHaveBeenCalledWith('bold');

      const italicBtn = buttons.find(b => b.getAttribute('title')?.includes('Italic'));
      const h1Btn = buttons.find(b => b.getAttribute('title')?.includes('Heading 1'));
      const listBtn = buttons.find(b => b.getAttribute('title')?.includes('Bullet List'));
      const imageBtn = buttons.find(b => b.getAttribute('title')?.includes('Attach Image'));
      const drawBtn = buttons.find(b => b.getAttribute('title')?.includes('Draw / Canvas'));

      expect(italicBtn).toBeTruthy();
      expect(h1Btn).toBeTruthy();
      expect(listBtn).toBeTruthy();
      expect(imageBtn).toBeTruthy();
      expect(drawBtn).toBeTruthy();
    });

    it('retains all export and import options in EditorHeader navbar menu', async () => {
      const handleExportPdf = vi.fn();
      const handleExportMd = vi.fn();
      const handleImportMd = vi.fn();

      const container = await renderElement(
        <EditorHeader
          notebook={{
            id: 'note-1',
            moduleId: 'mod-1',
            title: 'Quantum Mechanics',
            content: 'Hello world',
            contentHash: 'hash-1',
            attachments: {},
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          }}
          onToggleSidebar={vi.fn()}
          onExportPdf={handleExportPdf}
          onExportMd={handleExportMd}
          onImportMd={handleImportMd}
        />
      );

      const buttons = Array.from(container.querySelectorAll('button'));
      const exportTrigger = buttons.find(b => b.getAttribute('aria-label')?.includes('Notebook actions'));
      expect(exportTrigger).toBeTruthy();

      await act(async () => {
        exportTrigger!.click();
      });

      expect(container.textContent).toContain('Export as PDF');
      expect(container.textContent).toContain('Export as Markdown');
      expect(container.textContent).toContain('Import Markdown (.md)');

      const menuButtons = Array.from(container.querySelectorAll('button'));
      const pdfBtn = menuButtons.find(b => b.textContent?.includes('Export as PDF'));
      expect(pdfBtn).toBeTruthy();

      await act(async () => {
        pdfBtn!.click();
      });
      expect(handleExportPdf).toHaveBeenCalledTimes(1);
    });
  });
});
