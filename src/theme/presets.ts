import { Oxanium_400Regular } from '@expo-google-fonts/oxanium/400Regular';
import { Oxanium_500Medium } from '@expo-google-fonts/oxanium/500Medium';
import { Oxanium_600SemiBold } from '@expo-google-fonts/oxanium/600SemiBold';
import { Oxanium_700Bold } from '@expo-google-fonts/oxanium/700Bold';
import { Oxanium_800ExtraBold } from '@expo-google-fonts/oxanium/800ExtraBold';
import { PublicSans_400Regular } from '@expo-google-fonts/public-sans/400Regular';
import { PublicSans_500Medium } from '@expo-google-fonts/public-sans/500Medium';
import { PublicSans_600SemiBold } from '@expo-google-fonts/public-sans/600SemiBold';
import { PublicSans_700Bold } from '@expo-google-fonts/public-sans/700Bold';
import { PublicSans_800ExtraBold } from '@expo-google-fonts/public-sans/800ExtraBold';
import { Roboto_400Regular } from '@expo-google-fonts/roboto/400Regular';
import { Roboto_500Medium } from '@expo-google-fonts/roboto/500Medium';
import { Roboto_600SemiBold } from '@expo-google-fonts/roboto/600SemiBold';
import { Roboto_700Bold } from '@expo-google-fonts/roboto/700Bold';
import { Roboto_800ExtraBold } from '@expo-google-fonts/roboto/800ExtraBold';
import type { FontFamilyDefinition, FontSource } from 'expo-font';

import type { AccentId, BaseId, FontId, ThemeSettings } from '@/db/types';

export type ResolvedMode = 'dark' | 'light';

/** Space-separated RGB triplets; `rgb()` turns them into colors. */
type Rgb = `${number} ${number} ${number}`;

/** The one brand color. Each base picks the step tuned for its mode. */
export interface AccentPreset {
  id: AccentId;
  name: string;
  color: Record<ResolvedMode, Rgb>;
  /** Text/icons drawn on top of the accent. */
  on: Record<ResolvedMode, Rgb>;
}

const ON_DARK_STEP: Record<ResolvedMode, Rgb> = { dark: '12 10 24', light: '255 255 255' };

export const ACCENTS: AccentPreset[] = [
  { id: 'blue', name: 'Blue', color: { dark: '10 132 255', light: '0 122 255' }, on: { dark: '255 255 255', light: '255 255 255' } },
  { id: 'violet', name: 'Violet', color: { dark: '167 139 250', light: '124 58 237' }, on: ON_DARK_STEP },
  { id: 'ocean', name: 'Ocean', color: { dark: '56 189 248', light: '2 132 199' }, on: ON_DARK_STEP },
  { id: 'emerald', name: 'Emerald', color: { dark: '52 211 153', light: '5 150 105' }, on: ON_DARK_STEP },
  { id: 'sunset', name: 'Sunset', color: { dark: '251 146 60', light: '234 88 12' }, on: ON_DARK_STEP },
  { id: 'rose', name: 'Rose', color: { dark: '251 113 133', light: '225 29 72' }, on: ON_DARK_STEP },
];

/** Background base: every neutral surface and text color, and therefore the mode. */
export interface BasePreset {
  id: BaseId;
  name: string;
  mode: ResolvedMode;
  background: Rgb;
  card: Rgb;
  /** Secondary surfaces: inputs, hover, chips. */
  muted: Rgb;
  foreground: Rgb;
  mutedForeground: Rgb;
  border: Rgb;
  input: Rgb;
}

export const BASES: BasePreset[] = [
  { id: 'midnight', name: 'Midnight', mode: 'dark', background: '9 9 15', card: '24 24 34', muted: '39 39 52', foreground: '244 244 248', mutedForeground: '161 161 178', border: '52 52 70', input: '63 63 80' },
  { id: 'graphite', name: 'Graphite', mode: 'dark', background: '20 20 22', card: '32 32 35', muted: '46 46 50', foreground: '245 245 247', mutedForeground: '160 160 168', border: '60 60 65', input: '74 74 80' },
  { id: 'black', name: 'Black', mode: 'dark', background: '0 0 0', card: '18 18 20', muted: '32 32 36', foreground: '245 245 247', mutedForeground: '152 152 160', border: '44 44 48', input: '58 58 62' },
  { id: 'cloud', name: 'Cloud', mode: 'light', background: '244 244 250', card: '255 255 255', muted: '232 232 240', foreground: '15 15 25', mutedForeground: '100 100 120', border: '218 218 230', input: '210 210 222' },
  { id: 'paper', name: 'Paper', mode: 'light', background: '247 243 236', card: '255 253 249', muted: '236 230 220', foreground: '30 26 20', mutedForeground: '110 101 88', border: '226 218 204', input: '214 205 190' },
  { id: 'white', name: 'White', mode: 'light', background: '255 255 255', card: '246 246 248', muted: '236 236 240', foreground: '10 10 14', mutedForeground: '105 105 116', border: '226 226 232', input: '212 212 220' },
];

export interface FontPreset {
  id: FontId;
  name: string;
  /** undefined = platform default. */
  family: string | undefined;
}

export const FONTS: FontPreset[] = [
  { id: 'system', name: 'System', family: undefined },
  { id: 'public-sans', name: 'Public Sans', family: 'Public Sans' },
  { id: 'roboto', name: 'Roboto', family: 'Roboto' },
  { id: 'oxanium', name: 'Oxanium', family: 'Oxanium' },
];

/** The weights the app uses (normal, medium, semibold, bold, extrabold); fontWeight picks the face. */
const faces = (...files: FontSource[]) => files.map((path, i) => ({ path, weight: 400 + i * 100 }));

/** Loaded once at startup by AppProvider. */
export const FONT_FAMILIES: FontFamilyDefinition[] = [
  { fontFamily: 'Public Sans', fontDefinitions: faces(PublicSans_400Regular, PublicSans_500Medium, PublicSans_600SemiBold, PublicSans_700Bold, PublicSans_800ExtraBold) },
  { fontFamily: 'Roboto', fontDefinitions: faces(Roboto_400Regular, Roboto_500Medium, Roboto_600SemiBold, Roboto_700Bold, Roboto_800ExtraBold) },
  { fontFamily: 'Oxanium', fontDefinitions: faces(Oxanium_400Regular, Oxanium_500Medium, Oxanium_600SemiBold, Oxanium_700Bold, Oxanium_800ExtraBold) },
];

/** Expense (red) and income (green): the only fixed colors besides category and label colors. */
const MONEY: Record<ResolvedMode, { expense: Rgb; income: Rgb }> = {
  dark: { expense: '248 113 113', income: '74 222 128' },
  light: { expense: '220 38 38', income: '22 163 74' },
};

const find = <T extends { id: string }>(list: T[], id: string) => list.find((p) => p.id === id) ?? list[0];
export const getAccent = (id: AccentId) => find(ACCENTS, id);
export const getBase = (id: BaseId) => find(BASES, id);
export const getFont = (id: FontId) => find(FONTS, id);

export const rgb = (t: Rgb, alpha = 1) => {
  const [r, g, b] = t.split(' ');
  return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** CSS variables for VariableContextProvider: complete colors, read as `var(--token)` in global.css. */
export function themeVariables(theme: ThemeSettings): Record<`--${string}`, string> {
  const base = getBase(theme.base);
  const accent = getAccent(theme.accent);
  const { mode } = base;
  const money = MONEY[mode];
  const vars: Record<`--${string}`, Rgb> = {
    '--background': base.background,
    '--foreground': base.foreground,
    '--card': base.card,
    '--popover': base.card,
    '--popover-foreground': base.foreground,
    '--secondary': base.muted,
    '--secondary-foreground': base.foreground,
    '--muted': base.muted,
    '--muted-foreground': base.mutedForeground,
    // gluestack's neutral hover surface, not the accent color.
    '--accent': base.muted,
    '--accent-foreground': base.foreground,
    '--border': base.border,
    '--input': base.input,
    '--primary': accent.color[mode],
    '--primary-foreground': accent.on[mode],
    '--ring': accent.color[mode],
    '--destructive': money.expense,
    '--destructive-foreground': '255 255 255',
    '--success': money.income,
  };
  return Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, rgb(v)]));
}

/** Plain JS values for native props that can't use className (tab bar, SVG, TextInput). */
export function themePalette(theme: ThemeSettings) {
  const base = getBase(theme.base);
  const accent = getAccent(theme.accent);
  const { mode } = base;
  const dark = mode === 'dark';
  return {
    mode,
    /** The accent color. */
    primary: rgb(accent.color[mode]),
    primaryForeground: rgb(accent.on[mode]),
    background: rgb(base.background),
    card: rgb(base.card),
    foreground: rgb(base.foreground),
    muted: rgb(base.mutedForeground),
    /** Hairline border for cards and panels. */
    border: rgb(base.foreground, dark ? 0.12 : 0.08),
    /** Expense red. */
    destructive: rgb(MONEY[mode].expense),
    /** Income green. */
    success: rgb(MONEY[mode].income),
    /** Dims the screen behind a bottom panel. */
    scrim: dark ? 'rgba(0, 0, 0, 0.6)' : 'rgba(15, 15, 25, 0.45)',
    /** fontFamily for Text and TextInput; undefined = platform default. */
    font: getFont(theme.font).family,
  };
}

export type ThemePalette = ReturnType<typeof themePalette>;
