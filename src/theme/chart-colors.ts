import type { ResolvedMode } from './presets';

export const CHART_SLOTS: { dark: string; light: string; name: string }[] = [
  { name: 'Blue', dark: '#3987e5', light: '#2a78d6' },
  { name: 'Orange', dark: '#d95926', light: '#eb6834' },
  { name: 'Aqua', dark: '#199e70', light: '#1baf7a' },
  { name: 'Yellow', dark: '#c98500', light: '#eda100' },
  { name: 'Magenta', dark: '#d55181', light: '#e87ba4' },
  { name: 'Green', dark: '#0ca30c', light: '#008300' },
  { name: 'Violet', dark: '#9085e9', light: '#6250d6' },
  { name: 'Red', dark: '#e66767', light: '#e34948' },
];

export const NEUTRAL_DARK = '#8a8a96';
export const NEUTRAL_LIGHT = '#8c8c99';

const DARK_TO_LIGHT = new Map<string, string>([
  ...CHART_SLOTS.map((s) => [s.dark.toLowerCase(), s.light] as [string, string]),
  [NEUTRAL_DARK, NEUTRAL_LIGHT],
]);

/** Category color as stored -> the step to draw in the current mode. */
export function chartColor(stored: string, mode: ResolvedMode): string {
  if (mode === 'dark') return stored;
  return DARK_TO_LIGHT.get(stored.toLowerCase()) ?? stored;
}

/** Swatches offered for new categories (fixed order). */
export const CATEGORY_SWATCHES = [...CHART_SLOTS.map((s) => s.dark), NEUTRAL_DARK];
