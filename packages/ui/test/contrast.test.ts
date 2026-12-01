import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const tok = (name: string): string => {
  const m = new RegExp(`--color-${name}: *(#[0-9a-fA-F]{6})`).exec(css);
  if (!m) throw new Error(`token --color-${name} not found`);
  return m[1]!.toLowerCase();
};
const lum = (h: string) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

// [foreground token, background token, minimum ratio, description]
const TEXT: Array<[string, string, number]> = [
  ['ink', 'canvas', 4.5],
  ['ink', 'surface', 4.5],
  ['muted', 'canvas', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'raised', 4.5],
  ['primary', 'surface', 4.5],
  ['primary', 'canvas', 4.5],
  ['surface', 'primary', 4.5],
  ['surface', 'primary-hover', 4.5],
  ['link', 'canvas', 4.5],
  ['link', 'surface', 4.5],
  ['success', 'success-bg', 4.5],
  ['warning', 'warning-bg', 4.5],
  ['danger', 'danger-bg', 4.5],
  ['info', 'info-bg', 4.5],
  ['surface', 'danger-solid', 4.5],
  ['on-night', 'night', 4.5],
  ['on-night-muted', 'night', 4.5],
  ['accent-night', 'night', 4.5],
  ['on-night', 'night-2', 4.5],
  ['on-night-muted', 'night-2', 4.5],
  ['accent-night', 'night-2', 4.5],
  ['night', 'accent-night', 4.5],
  ['night', 'accent-night-hover', 4.5],
  ['danger-night', 'night-2', 4.5],
  ['success-night', 'night-2', 4.5],
  ['ink', 'success-bg', 4.5],
  ['ink', 'warning-bg', 4.5],
  ['ink', 'danger-bg', 4.5],
  ['ink', 'info-bg', 4.5],
  ['on-night', 'void', 4.5],
  ['on-night-muted', 'void', 4.5],
  ['dim', 'void', 4.5],
  ['accent-night', 'void', 4.5],
  ['danger-night', 'void', 4.5],
  ['success-night', 'void', 4.5],
  ['warn-night', 'void', 4.5],
  ['on-night', 'void-3', 4.5],
  ['on-night-muted', 'void-3', 4.5],
  ['dim', 'void-3', 4.5],
  ['accent-night', 'void-3', 4.5],
  ['danger-night', 'void-3', 4.5],
  ['success-night', 'void-3', 4.5],
  ['warn-night', 'void-3', 4.5],
  ['void', 'accent-night', 4.5],
];
const NON_TEXT: Array<[string, string, number]> = [
  ['control', 'surface', 3],
  ['control', 'canvas', 3],
  ['focus', 'canvas', 3],
  ['focus', 'surface', 3],
  ['focus', 'raised', 3],
  ['focus-night', 'night', 3],
  ['focus-night', 'void', 3],
  ['line-night', 'night', 3],
  ['success-line', 'surface', 3],
  ['warning-line', 'surface', 3],
  ['danger-line', 'surface', 3],
  ['info-line', 'surface', 3],
  ['primary', 'canvas', 3],
];

// The dark theme must satisfy every pairing the light theme does, using its d-* tokens.
const dark = (pairs: Array<[string, string, number]>) => pairs.filter(([a, b]) => !/night|void|dim|hair/.test(a + b)).map(([a, b, min]) => ['d-' + a, 'd-' + b, min] as [string, string, number]);
const DARK_TEXT = dark(TEXT);
const DARK_NON_TEXT = dark(NON_TEXT);

describe('WCAG 2.2 AA contrast of design tokens', () => {
  it.each(TEXT)('text %s on %s >= %f:1 (1.4.3)', (fg, bg, min) => expect(ratio(tok(fg), tok(bg))).toBeGreaterThanOrEqual(min));
  it.each(NON_TEXT)('component/graphic %s vs %s >= %f:1 (1.4.11)', (fg, bg, min) => expect(ratio(tok(fg), tok(bg))).toBeGreaterThanOrEqual(min));
  it.each(DARK_TEXT)('dark theme: text %s on %s >= %f:1 (1.4.3)', (fg, bg, min) => expect(ratio(tok(fg), tok(bg))).toBeGreaterThanOrEqual(min));
  it.each(DARK_NON_TEXT)('dark theme: component/graphic %s vs %s >= %f:1 (1.4.11)', (fg, bg, min) => expect(ratio(tok(fg), tok(bg))).toBeGreaterThanOrEqual(min));
});
