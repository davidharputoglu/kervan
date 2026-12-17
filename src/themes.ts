export type ThemeCategory = 'turquoise' | 'dark' | 'black' | 'retro' | 'custom';

export interface ThemeColors {
  primary: string;
  secondary: string;
  bg: string;
  card: string;
  accent: string;
  title: string;
  text: string;
  muted: string;
}

export interface Theme {
  id: string;
  name: string;
  category: ThemeCategory;
  colors: ThemeColors;
  retro?: boolean;
  builtin?: boolean;
}

export const THEMES: Theme[] = [
  {
    id: 'turquoise-ocean',
    name: 'Turquoise Océanique',
    category: 'turquoise',
    builtin: true,
    colors: {
      primary: '#06b6d4', secondary: '#0891b2', bg: '#082531', card: '#0d3748',
      accent: '#22d3ee', title: '#67e8f9', text: '#e0f7fa', muted: '#8fc7d6',
    },
  },
  {
    id: 'turquoise-electric',
    name: 'Turquoise Électrique',
    category: 'turquoise',
    builtin: true,
    colors: {
      primary: '#00e5ff', secondary: '#00a3c4', bg: '#041b2d', card: '#0a2a44',
      accent: '#5cf2ff', title: '#a5f3fc', text: '#e6fbff', muted: '#7fb8cc',
    },
  },
  {
    id: 'neo-mint',
    name: 'Néo-Mint',
    category: 'turquoise',
    builtin: true,
    colors: {
      primary: '#2dd4bf', secondary: '#14b8a6', bg: '#062a29', card: '#0c3a38',
      accent: '#5eead4', title: '#99f6e4', text: '#e6fffa', muted: '#8ac7c0',
    },
  },
  {
    id: 'minuit',
    name: 'Bleu Nuit Minuit',
    category: 'dark',
    builtin: true,
    colors: {
      primary: '#3b82f6', secondary: '#1d4ed8', bg: '#0b1220', card: '#121c30',
      accent: '#60a5fa', title: '#93c5fd', text: '#e2e8f0', muted: '#94a3b8',
    },
  },
  {
    id: 'emeraude',
    name: 'Émeraude Sombre',
    category: 'dark',
    builtin: true,
    colors: {
      primary: '#059669', secondary: '#047857', bg: '#071711', card: '#0d261d',
      accent: '#34d399', title: '#6ee7b7', text: '#e7f7ef', muted: '#8fb8a5',
    },
  },
  {
    id: 'charbon',
    name: 'Charbon Minimaliste',
    category: 'dark',
    builtin: true,
    colors: {
      primary: '#525252', secondary: '#404040', bg: '#121212', card: '#1c1c1c',
      accent: '#a3a3a3', title: '#e5e5e5', text: '#f5f5f5', muted: '#a3a3a3',
    },
  },
  {
    id: 'oled',
    name: 'Noir Absolu OLED',
    category: 'black',
    builtin: true,
    colors: {
      primary: '#06b6d4', secondary: '#0891b2', bg: '#000000', card: '#0a0a0a',
      accent: '#22d3ee', title: '#67e8f9', text: '#e6ffff', muted: '#8aa8ae',
    },
  },
  {
    id: 'imperial',
    name: 'Noir Impérial & Or',
    category: 'black',
    builtin: true,
    colors: {
      primary: '#d4af37', secondary: '#a8862a', bg: '#000000', card: '#12100a',
      accent: '#facc15', title: '#fde68a', text: '#fdf6e3', muted: '#b8a97e',
    },
  },
  {
    id: 'openttd-retro',
    name: 'OpenTTD Rétro 1994',
    category: 'retro',
    builtin: true,
    retro: true,
    colors: {
      primary: '#51697a', secondary: '#3b4a56', bg: '#1f4f7a', card: '#b8b8b8',
      accent: '#0000e0', title: '#ffffff', text: '#000000', muted: '#333333',
    },
  },
];

const CUSTOM_KEY = 'kervan-custom-themes';
const ACTIVE_KEY = 'kervan-theme-active';

export function loadCustomThemes(): Theme[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as Theme[];
    return Array.isArray(arr) ? arr.filter((t) => t && t.id && t.colors) : [];
  } catch {
    return [];
  }
}

export function saveCustomThemes(list: Theme[]) {
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
}

export function allThemes(custom: Theme[]): Theme[] {
  return [...THEMES, ...custom];
}

export function getActiveThemeId(): string {
  return localStorage.getItem(ACTIVE_KEY) || 'turquoise-ocean';
}

export function setActiveThemeId(id: string) {
  localStorage.setItem(ACTIVE_KEY, id);
}

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h || '000000', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const c = theme.colors;
  const vars: Record<string, string> = {
    '--bg': c.bg,
    '--card': c.card,
    '--card2': theme.retro ? '#c8c8c8' : rgba(c.card, 1),
    '--primary': c.primary,
    '--secondary': c.secondary,
    '--accent': c.accent,
    '--title': c.title,
    '--text': c.text,
    '--muted': c.muted,
    '--border': rgba(c.primary, 0.35),
    '--glow': rgba(c.accent, 0.35),
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  // Dérivés calculés à partir des couleurs
  const [r, g, b] = hexToRgb(c.card);
  const lighter = `rgb(${Math.min(255, r + 18)},${Math.min(255, g + 18)},${Math.min(255, b + 18)})`;
  const darker = `rgb(${Math.max(0, r - 14)},${Math.max(0, g - 14)},${Math.max(0, b - 14)})`;
  root.style.setProperty('--card-hi', theme.retro ? '#d6d6d6' : lighter);
  root.style.setProperty('--card-lo', theme.retro ? '#a0a0a0' : darker);
  root.dataset.retro = theme.retro ? 'true' : 'false';
  root.style.colorScheme = theme.category === 'dark' || theme.category === 'black' || theme.category === 'turquoise' ? 'dark' : 'light';
}

export const THEME_CATEGORY_LABEL: Record<ThemeCategory, string> = {
  turquoise: 'Turquoise',
  dark: 'Sombres (Dark)',
  black: 'Noires (Black OLED)',
  retro: 'Rétro',
  custom: 'Personnalisés',
};

export function makeCustomTheme(name: string, colors: ThemeColors, id?: string): Theme {
  return {
    id: id || 'custom-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name,
    category: 'custom',
    colors,
    builtin: false,
  };
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
