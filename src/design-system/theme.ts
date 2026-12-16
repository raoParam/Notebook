/**
 * Notebook Design Tokens and Theme Presets
 * All 13 theme families share the canvas, ink, and accent color roles.
 */

export interface ThemeColors {
  bgApp: string;
  bgPaper: string;
  bgSidebar: string;
  accent: string;
  accentSoft: string;
  gold: string;
  border: string;
  ink: string;
  inkSoft: string;
  inkMuted: string;
  hover: string;
  danger: string;
}

export interface DerivedThemeTokens {
  dangerHover: string;
  success: string;
  warning: string;
  info: string;
  codeBg: string;
  codeInk: string;
  accentText: string;
}

export interface CustomTheme {
  id: string;
  name: string;
  isDark: boolean;
  colors: ThemeColors;
}

export type ThemeMode = 'light' | 'dark';

export type ThemeFamilyId =
  | 'evergreen'
  | 'terracotta'
  | 'burgundy'
  | 'olive'
  | 'cocoa'
  | 'aubergine'
  | 'indigo'
  | 'midnight'
  | 'graphite'
  | 'slate'
  | 'forest'
  | 'rose'
  | 'arctic';

export type BuiltInThemeId = `${ThemeFamilyId}-${ThemeMode}`;

export interface ThemeFamilyDefinition {
  id: ThemeFamilyId;
  name: string;
  light: { main: string; support: string; accent: string; ink?: string };
  dark: { main: string; support: string; accent: string; ink?: string };
}

export interface ThemePreset {
  id: BuiltInThemeId;
  familyId: ThemeFamilyId;
  name: string;
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  derived: DerivedThemeTokens;
}

/* ─── Deterministic Color Math Helpers ─────────────────────────── */

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return toHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickContrastText(bgHex: string): string {
  const lightText = '#FFFFFF';
  const darkText = '#111312';
  if (contrastRatio(lightText, bgHex) >= 4.5) return lightText;
  return contrastRatio(darkText, bgHex) >= 4.5 ? darkText : '#000000';
}

/* ─── Theme families ───────────────────────────────────────────── */

export const THEME_FAMILIES: readonly ThemeFamilyDefinition[] = [
  {
    id: 'evergreen',
    name: 'Evergreen (Default)',
    light: { main: '#F7F4EE', support: '#DDE1D7', accent: '#29382B', ink: '#191714' },
    dark: { main: '#191A17', support: '#20211D', accent: '#344735', ink: '#F1EEE6' },
  },
  {
    id: 'terracotta',
    name: 'Terracotta Studio',
    light: { main: '#F6F0E8', support: '#E5D8CB', accent: '#B85C43' },
    dark: { main: '#171311', support: '#30231F', accent: '#E17B5B' },
  },
  {
    id: 'burgundy',
    name: 'Burgundy Library',
    light: { main: '#F5F0EF', support: '#E5D8DC', accent: '#913D58' },
    dark: { main: '#171215', support: '#302128', accent: '#D77B98' },
  },
  {
    id: 'olive',
    name: 'Olive & Parchment',
    light: { main: '#F3F2E9', support: '#E0E0CC', accent: '#777C42' },
    dark: { main: '#151610', support: '#292B20', accent: '#B5B875' },
  },
  {
    id: 'cocoa',
    name: 'Cocoa & Cream',
    light: { main: '#F4EEE6', support: '#DED0BF', accent: '#986344' },
    dark: { main: '#171310', support: '#30251E', accent: '#D69A70' },
  },
  {
    id: 'aubergine',
    name: 'Aubergine & Coral',
    light: { main: '#F7F5F2', support: '#E7E0EA', accent: '#B85C43' },
    dark: { main: '#141218', support: '#292430', accent: '#E98261' },
  },
  {
    id: 'indigo',
    name: 'Indigo & Electric Violet',
    light: { main: '#F3F3FA', support: '#DFDFF0', accent: '#6654B8' },
    dark: { main: '#11111A', support: '#252438', accent: '#A99AF5' },
  },
  {
    id: 'midnight',
    name: 'Midnight & Cyan',
    light: { main: '#F0F5F6', support: '#D8E7EA', accent: '#287F8D' },
    dark: { main: '#101619', support: '#202F35', accent: '#62C6D4' },
  },
  {
    id: 'graphite',
    name: 'Graphite & Tangerine',
    light: { main: '#F3F3F1', support: '#E1E1DE', accent: '#C94F2D' },
    dark: { main: '#111214', support: '#27292D', accent: '#FF8058' },
  },
  {
    id: 'slate',
    name: 'Slate & Silver',
    light: { main: '#F1F3F5', support: '#DDE2E7', accent: '#647A91' },
    dark: { main: '#11151A', support: '#252D36', accent: '#91B3D2' },
  },
  {
    id: 'forest',
    name: 'Forest & Sage',
    light: { main: '#F1F4EF', support: '#DCE6D9', accent: '#527C60' },
    dark: { main: '#111713', support: '#243128', accent: '#91C39B' },
  },
  {
    id: 'rose',
    name: 'Rose & Charcoal',
    light: { main: '#F7F1F2', support: '#EADCE1', accent: '#AD637C' },
    dark: { main: '#171316', support: '#30242A', accent: '#D995AE' },
  },
  {
    id: 'arctic',
    name: 'Arctic & Cobalt',
    light: { main: '#F1F5FA', support: '#DCE5F1', accent: '#4169A8' },
    dark: { main: '#10151E', support: '#202D40', accent: '#83AEF0' },
  },
] as const;

function buildPalette(
  main: string,
  support: string,
  accent: string,
  isDark: boolean,
  inkOverride?: string
): { colors: ThemeColors; derived: DerivedThemeTokens } {
  const bgApp = main;
  const bgSidebar = support;
  const bgPaper = isDark ? mixHex(main, support, 0.36) : mixHex(main, '#FFFFFF', 0.68);
  const ink = inkOverride ?? (isDark ? mixHex('#F5F3EE', main, 0.08) : mixHex('#1A1816', main, 0.08));
  const inkSoft = isDark ? mixHex(ink, main, 0.20) : mixHex(ink, main, 0.22);
  const inkMuted = mixHex(ink, main, isDark ? 0.34 : 0.25);
  const border = isDark ? mixHex(support, ink, 0.16) : mixHex(support, ink, 0.14);
  const hover = isDark ? mixHex(support, accent, 0.12) : mixHex(support, accent, 0.08);
  const accentText = pickContrastText(accent);
  const accentSoft = mixHex(accent, accentText === '#FFFFFF' ? '#000000' : '#FFFFFF', 0.12);
  const gold = mixHex(accent, isDark ? '#D4BA7A' : '#9E824C', 0.45);
  const danger = isDark ? '#E58A7E' : '#B5382A';

  return {
    colors: Object.freeze({
      bgApp,
      bgPaper,
      bgSidebar,
      accent,
      accentSoft,
      gold,
      border,
      ink,
      inkSoft,
      inkMuted,
      hover,
      danger,
    }),
    derived: Object.freeze({
      dangerHover: isDark ? '#F1A398' : '#94271B',
      success: isDark ? '#7CC292' : '#2E6F49',
      warning: isDark ? '#DFB468' : '#96651B',
      info: isDark ? '#8CB4CC' : '#3C6582',
      codeBg: isDark ? mixHex(main, '#000000', 0.28) : mixHex(ink, main, 0.05),
      codeInk: isDark ? ink : '#FAF8F5',
      accentText,
    }),
  };
}

export const DEFAULT_THEME_FAMILY: ThemeFamilyId = 'evergreen';
export const DEFAULT_LIGHT_THEME_ID: BuiltInThemeId = 'evergreen-light';
export const DEFAULT_DARK_THEME_ID: BuiltInThemeId = 'evergreen-dark';

/**
 * All built-in theme presets (13 families × Light/Dark).
 */
export const THEME_PRESETS: Record<BuiltInThemeId, ThemePreset> = (() => {
  const map = {} as Record<BuiltInThemeId, ThemePreset>;
  for (const family of THEME_FAMILIES) {
    for (const mode of ['light', 'dark'] as const) {
      const id: BuiltInThemeId = `${family.id}-${mode}`;
      const isDark = mode === 'dark';
      const spec = family[mode];
      const palette = buildPalette(spec.main, spec.support, spec.accent, isDark, spec.ink);
      const colors = family.id === DEFAULT_THEME_FAMILY
        ? Object.freeze({
            ...palette.colors,
            bgPaper: isDark ? '#24251F' : '#FBF9F5',
            inkSoft: isDark ? '#AAA69B' : '#56534D',
            inkMuted: isDark ? '#AAA69B' : '#605C56',
            border: isDark ? '#3B3C34' : '#DDD7CE',
            hover: isDark ? '#2C2D26' : '#EAECE4',
            gold: '#D99563',
          })
        : palette.colors;
      const { derived } = palette;
      map[id] = {
        id,
        familyId: family.id,
        name: family.name,
        mode,
        isDark,
        colors,
        derived,
      };
    }
  }
  return map;
})();

/**
 * Legacy Paper & Ink constants retained for compatibility/migration.
 */
export const PAPER_COLORS: Readonly<ThemeColors> = THEME_PRESETS['terracotta-light'].colors;
export const INK_COLORS: Readonly<ThemeColors> = THEME_PRESETS['terracotta-dark'].colors;

/**
 * Fallback mapping for legacy theme IDs saved in localStorage.
 */
export const LEGACY_THEME_FALLBACKS: Readonly<Record<string, BuiltInThemeId>> = Object.freeze({
  paper: 'terracotta-light',
  light: 'terracotta-light',
  ink: 'terracotta-dark',
  dark: 'terracotta-dark',
  ocean: 'midnight-dark',
  dracula: 'indigo-dark',
  nord: 'slate-dark',
  gruvbox: 'cocoa-dark',
});

/**
 * Mapping from ThemeColors keys to CSS variable names defined in tokens.css.
 */
export const THEME_COLOR_VARS: Readonly<Record<keyof ThemeColors, string>> = Object.freeze({
  bgApp: '--bg-app',
  bgPaper: '--bg-paper',
  bgSidebar: '--bg-sidebar',
  accent: '--accent',
  accentSoft: '--accent-soft',
  gold: '--gold',
  border: '--border',
  ink: '--ink',
  inkSoft: '--ink-soft',
  inkMuted: '--ink-muted',
  hover: '--hover',
  danger: '--danger',
});

/**
 * Resolve any theme ID string (including legacy ones) to a safe theme ID.
 */
export function resolveThemeId(id: string | null | undefined): string {
  if (!id) return DEFAULT_LIGHT_THEME_ID;
  if (id in THEME_PRESETS) return id;
  if (id in LEGACY_THEME_FALLBACKS) return LEGACY_THEME_FALLBACKS[id];
  return id;
}

/**
 * Extract family & mode from a built-in theme ID (or return default family).
 */
export function parseBuiltInThemeId(id: string): { familyId: ThemeFamilyId; mode: ThemeMode } | null {
  const preset = THEME_PRESETS[id as BuiltInThemeId];
  if (!preset) return null;
  return { familyId: preset.familyId, mode: preset.mode };
}
