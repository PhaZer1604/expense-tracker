/**
 * Applies an alpha to a `#RRGGBB` (stored colors) or `rgb(r, g, b)` (theme palette) color.
 * Appending a hex suffix to an `rgb()` string doesn't work: React Native ignores
 * the suffix and renders the color fully opaque.
 */
export function withAlpha(color: string, alpha: number): string {
  const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(color);
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`;
  if (/^#[0-9a-f]{6}$/i.test(color)) {
    return `${color}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`;
  }
  return color;
}
