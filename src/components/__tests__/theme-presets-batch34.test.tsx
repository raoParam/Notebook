// @vitest-environment jsdom
import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LEGACY_THEME_FALLBACKS,
  THEME_FAMILIES,
  THEME_PRESETS,
  contrastRatio,
  resolveThemeId,
  type BuiltInThemeId,
} from '@/design-system/theme';
import { ThemeProvider, useTheme, DEFAULT_FONTS } from '@/components/ThemeProvider';
import { AppearanceSettings } from '@/components/settings/AppearanceSettings';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function createStorageMock() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('Batch 3.4 — Complete Theme Preset System', () => {
  const roots: Array<{ unmount: () => Promise<void> }> = [];

  beforeEach(() => {
    document.body.innerHTML = '';
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
    Object.defineProperty(window, 'localStorage', {
      value: createStorageMock(),
      configurable: true,
    });
  });

  afterEach(async () => {
    while (roots.length > 0) {
      const item = roots.pop();
      if (item) await item.unmount();
    }
  });

  it('defines all 13 theme families and 26 Light/Dark combinations with exact 60-30-10 base colors', () => {
    expect(THEME_FAMILIES).toHaveLength(13);
    expect(Object.keys(THEME_PRESETS)).toHaveLength(26);

    for (const family of THEME_FAMILIES) {
      const light = THEME_PRESETS[`${family.id}-light` as BuiltInThemeId];
      const dark = THEME_PRESETS[`${family.id}-dark` as BuiltInThemeId];

      expect(light.isDark).toBe(false);
      expect(light.colors.bgApp).toBe(family.light.main);
      expect(light.colors.bgSidebar).toBe(family.light.support);
      expect(light.colors.accent).toBe(family.light.accent);

      expect(dark.isDark).toBe(true);
      expect(dark.colors.bgApp).toBe(family.dark.main);
      expect(dark.colors.bgSidebar).toBe(family.dark.support);
      expect(dark.colors.accent).toBe(family.dark.accent);
    }
  });

  it('ensures readable contrast for content and primary actions across all 26 presets', () => {
    for (const preset of Object.values(THEME_PRESETS)) {
      expect(contrastRatio(preset.colors.ink, preset.colors.bgApp)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(preset.colors.ink, preset.colors.bgPaper)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(preset.colors.inkMuted, preset.colors.bgApp)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset.colors.inkMuted, preset.colors.bgSidebar)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset.derived.accentText, preset.colors.accent)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset.derived.accentText, preset.colors.accentSoft)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('migrates legacy Paper/Ink and old theme IDs safely', () => {
    expect(LEGACY_THEME_FALLBACKS.paper).toBe('terracotta-light');
    expect(LEGACY_THEME_FALLBACKS.ink).toBe('terracotta-dark');
    expect(resolveThemeId('paper')).toBe('terracotta-light');
    expect(resolveThemeId('ink')).toBe('terracotta-dark');
    expect(resolveThemeId('light')).toBe('terracotta-light');
    expect(resolveThemeId('dark')).toBe('terracotta-dark');
  });

  it('switches themes, applies DOM tokens, persists across remount, and never remounts the editor', async () => {
    const mountCount = vi.fn();

    function EditorHarness() {
      const { themeId, selectTheme } = useTheme();
      const [draft, setDraft] = useState('unsaved draft');
      React.useEffect(() => {
        mountCount();
      }, []);

      return (
        <div>
          <span data-testid="theme-id">{themeId}</span>
          <input
            aria-label="Draft"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="button" onClick={() => selectTheme('indigo-dark')}>
            Switch Indigo Dark
          </button>
          <button type="button" onClick={() => selectTheme('midnight-light')}>
            Switch Midnight Light
          </button>
        </div>
      );
    }

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    roots.push({
      unmount: async () => {
        await act(async () => root.unmount());
      },
    });

    await act(async () => {
      root.render(
        <ThemeProvider>
          <EditorHarness />
        </ThemeProvider>
      );
    });

    expect(mountCount).toHaveBeenCalledTimes(1);

    const input = container.querySelector('input[aria-label="Draft"]') as HTMLInputElement;
    expect(input.value).toBe('unsaved draft');

    await act(async () => {
      (container.querySelector('button:nth-of-type(1)') as HTMLButtonElement).click();
    });

    expect(mountCount).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('unsaved draft');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.getPropertyValue('--bg-app')).toBe('#11111A');
    expect(document.documentElement.style.getPropertyValue('--accent')).toBe('#A99AF5');
    expect(window.localStorage.getItem('nb-theme-id')).toBe('indigo-dark');

    await act(async () => {
      (container.querySelector('button:nth-of-type(2)') as HTMLButtonElement).click();
    });

    expect(mountCount).toHaveBeenCalledTimes(1);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.style.getPropertyValue('--bg-app')).toBe('#F0F5F6');
    expect(window.localStorage.getItem('nb-theme-id')).toBe('midnight-light');

    // Remount ThemeProvider (simulating reload) and verify persisted preference
    await act(async () => {
      root.unmount();
    });
    const root2 = createRoot(container);
    roots[0] = {
      unmount: async () => {
        await act(async () => root2.unmount());
      },
    };
    await act(async () => {
      root2.render(
        <ThemeProvider>
          <EditorHarness />
        </ThemeProvider>
      );
    });
    await act(async () => {
      await Promise.resolve();
    });

    expect(container.querySelector('[data-testid="theme-id"]')?.textContent).toBe('midnight-light');
  });

  it('renders all 12 presets in AppearanceSettings and preserves family when toggling Light/Dark', async () => {
    const onSelectTheme = vi.fn();

    function SettingsHarness() {
      const [id, setId] = useState<string>('forest-light');
      return (
        <AppearanceSettings
          themeId={id}
          activeColors={THEME_PRESETS[id as BuiltInThemeId].colors}
          customColors={THEME_PRESETS[id as BuiltInThemeId].colors}
          customThemeName="Custom"
          savedCustomThemes={[]}
          fonts={DEFAULT_FONTS}
          onSelectTheme={(next) => {
            setId(next);
            onSelectTheme(next);
          }}
          onDeleteCustomTheme={vi.fn()}
          onStartCustomizingTheme={vi.fn()}
          onCustomThemeNameChange={vi.fn()}
          onUpdateCustomColor={vi.fn()}
          onUpdateFont={vi.fn()}
          onResetFonts={vi.fn()}
          onResetCustomTheme={vi.fn()}
          onOpenImportDialog={vi.fn()}
          onExportJSON={vi.fn()}
          onSaveTheme={vi.fn()}
        />
      );
    }

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    roots.push({
      unmount: async () => {
        await act(async () => root.unmount());
      },
    });

    await act(async () => {
      root.render(<SettingsHarness />);
    });

    const presetButtons = container.querySelectorAll('.theme-presets-grid button');
    expect(presetButtons).toHaveLength(13);

    // Toggle Dark mode -> should preserve 'forest' family -> 'forest-dark'
    const darkBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Dark')
    );
    await act(async () => {
      darkBtn?.click();
    });
    expect(onSelectTheme).toHaveBeenCalledWith('forest-dark');

    // Select Arctic & Cobalt while in Dark mode -> 'arctic-dark'
    const arcticBtn = Array.from(presetButtons).find((b) =>
      b.textContent?.includes('Arctic & Cobalt')
    ) as HTMLButtonElement;
    await act(async () => {
      arcticBtn.click();
    });
    expect(onSelectTheme).toHaveBeenLastCalledWith('arctic-dark');
  });
});
