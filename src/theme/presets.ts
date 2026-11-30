import type { AccentId } from '@/db/types';

export type ResolvedMode = 'dark' | 'light';

/** Space-separated RGB triplets, consumed as `rgb(var(--token))` in global.css. */
type Rgb = `${number} ${number} ${number}`;

export interface AccentPreset {
  id: AccentId;
  name: string;
  primary: { dark: Rgb; light: Rgb };
  text?: { dark: Rgb; light: Rgb };
  onPrimary?: { dark: Rgb; light: Rgb };
}

const ON_PRIMARY: { dark: Rgb; light: Rgb } = { dark: '12 10 24', light: '255 255 255' };

export const ACCENTS: AccentPreset[] = [
  {
    id: 'blue',
    name: 'Blue',
    primary: { dark: '0 122 255', light: '0 122 255' }, // #007AFF
    text: { dark: '77 163 255', light: '0 91 189' },
    onPrimary: { dark: '255 255 255', light: '255 255 255' },
  },
  { id: 'violet', name: 'Violet', primary: { dark: '167 139 250', light: '124 58 237' } },
  { id: 'ocean', name: 'Ocean', primary: { dark: '56 189 248', light: '2 132 199' } },
  { id: 'emerald', name: 'Emerald', primary: { dark: '52 211 153', light: '5 150 105' } },
  { id: 'sunset', name: 'Sunset', primary: { dark: '251 146 60', light: '234 88 12' } },
  { id: 'rose', name: 'Rose', primary: { dark: '251 113 133', light: '225 29 72' } },
];

export function getAccent(id: AccentId): AccentPreset {
  return ACCENTS.find((a) => a.id === id) ?? ACCENTS[0];
}

/** Neutral surface tokens per mode (shared by all accents). */
const NEUTRALS: Record<ResolvedMode, Record<string, Rgb>> = {
  dark: {
    '--background': '9 9 15',
    '--foreground': '244 244 248',
    '--card': '24 24 34',
    '--popover': '24 24 34',
    '--popover-foreground': '244 244 248',
    '--secondary': '39 39 52',
    '--secondary-foreground': '244 244 248',
    '--muted': '39 39 52',
    '--muted-foreground': '161 161 178',
    '--accent': '39 39 52',
    '--accent-foreground': '244 244 248',
    '--border': '52 52 70',
    '--input': '63 63 80',
    '--destructive': '248 113 113',
    '--destructive-foreground': '255 255 255',
    '--success': '74 222 128',
  },
  light: {
    '--background': '244 244 250',
    '--foreground': '15 15 25',
    '--card': '255 255 255',
    '--popover': '255 255 255',
    '--popover-foreground': '15 15 25',
    '--secondary': '232 232 240',
    '--secondary-foreground': '15 15 25',
    '--muted': '232 232 240',
    '--muted-foreground': '100 100 120',
    '--accent': '232 232 240',
    '--accent-foreground': '15 15 25',
    '--border': '218 218 230',
    '--input': '210 210 222',
    '--destructive': '220 38 38',
    '--destructive-foreground': '255 255 255',
    '--success': '22 163 74',
  },
};

/** CSS variables for VariableContextProvider. */
export function themeVariables(mode: ResolvedMode, accentId: AccentId): Record<`--${string}`, string> {
  const accent = getAccent(accentId);
  return {
    ...NEUTRALS[mode],
    '--primary': accent.primary[mode],
    '--primary-text': (accent.text ?? accent.primary)[mode],
    '--primary-foreground': (accent.onPrimary ?? ON_PRIMARY)[mode],
    '--ring': accent.primary[mode],
  };
}

const rgb = (t: Rgb, alpha = 1) => {
  const [r, g, b] = t.split(' ');
  return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** Plain JS colors for native props that can't use className (tab bar, SVG, blur). */
export function themePalette(mode: ResolvedMode, accentId: AccentId) {
  const accent = getAccent(accentId);
  const n = NEUTRALS[mode];
  return {
    mode,
    primary: rgb(accent.primary[mode]),
    /** The accent as text or icons. */
    primaryText: rgb((accent.text ?? accent.primary)[mode]),
    primaryForeground: rgb((accent.onPrimary ?? ON_PRIMARY)[mode]),
    background: rgb(n['--background']),
    card: rgb(n['--card']),
    foreground: rgb(n['--foreground']),
    muted: rgb(n['--muted-foreground']),
    /** Hairline border for glass surfaces. */
    border: mode === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 15, 25, 0.08)',
    destructive: rgb(n['--destructive']),
    success: rgb(n['--success']),
    /** Dims the screen behind a bottom panel. */
    scrim: mode === 'dark' ? 'rgba(0, 0, 0, 0.6)' : 'rgba(15, 15, 25, 0.45)',
    /** Translucent fill for glass surfaces / solid fallback. */
    glassFill: mode === 'dark' ? 'rgba(30, 30, 46, 0.55)' : 'rgba(255, 255, 255, 0.6)',
    solidFill: mode === 'dark' ? 'rgba(28, 28, 42, 0.92)' : 'rgba(255, 255, 255, 0.94)',
  };
}

export type ThemePalette = ReturnType<typeof themePalette>;
