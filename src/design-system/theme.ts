/**
 * Notebook Design Tokens & Themes
 * Central source of truth for palette values established in tokens.css.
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

export interface CustomTheme {
  id: string;
  name: string;
  isDark: boolean;
  colors: ThemeColors;
}

export type BuiltInThemeId = 'paper' | 'ink';

/**
 * Paper palette (Warm Butter) — exact values from tokens.css
 */
export const PAPER_COLORS: Readonly<ThemeColors> = Object.freeze({
  bgApp: '#FBF7E9',
  bgPaper: '#FFFCF4',
  bgSidebar: '#F0EBDD',
  ink: '#29251F',
  inkSoft: '#625B4E',
  inkMuted: '#837B6D',
  accent: '#B96F4D',
  accentSoft: '#CE8665',
  gold: '#B28F50',
  border: '#DED6C4',
  danger: '#B5382A',
  hover: '#ECE5D5',
});

/**
 * Ink palette (Neutral Near Black) — exact values from tokens.css
 */
export const INK_COLORS: Readonly<ThemeColors> = Object.freeze({
  bgApp: '#101010',
  bgPaper: '#191919',
  bgSidebar: '#202020',
  ink: '#F4F0E8',
  inkSoft: '#B5AEA3',
  inkMuted: '#7E776E',
  accent: '#C47755',
  accentSoft: '#D58E6E',
  gold: '#C2A46D',
  border: '#343434',
  danger: '#E08A7E',
  hover: '#262626',
});

/**
 * Default built-in themes: Paper (light) and Ink (dark).
 */
export const THEME_PRESETS: Record<BuiltInThemeId, { name: string; isDark: boolean; colors: ThemeColors }> = {
  paper: {
    name: 'Paper',
    isDark: false,
    colors: PAPER_COLORS,
  },
  ink: {
    name: 'Ink',
    isDark: true,
    colors: INK_COLORS,
  },
};

/**
 * Fallback mapping for legacy theme IDs saved in localStorage.
 */
export const LEGACY_THEME_FALLBACKS: Readonly<Record<string, BuiltInThemeId>> = Object.freeze({
  light: 'paper',
  dark: 'ink',
  ocean: 'ink',
  dracula: 'ink',
  nord: 'ink',
  gruvbox: 'ink',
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
  if (!id) return 'paper';
  if (id in THEME_PRESETS) return id;
  if (id in LEGACY_THEME_FALLBACKS) return LEGACY_THEME_FALLBACKS[id];
  return id;
}
