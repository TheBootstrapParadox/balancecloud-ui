// Ticket: BAL-6. Text colours in the theme must meet WCAG AA (4.5:1 for normal text)
// on the surfaces they sit on, in light and dark. Reads the real tokens from app.css.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/css/app.css'), 'utf8');

function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no block ${selector}`);
  const body = css.slice(start, css.indexOf('}', start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

type RGB = [number, number, number];
function toRgb(value: string, backdrop: RGB): RGB {
  const rgba = value.match(/rgba?\(([^)]+)\)/);
  if (rgba) {
    const [r, g, b, a = '1'] = rgba[1].split(',').map((p) => Number.parseFloat(p));
    return [r, g, b].map((c, i) => a * c + (1 - a) * backdrop[i]) as RGB;
  }
  let hex = value.replace('#', '');
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  return [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as RGB;
}
function luminance([r, g, b]: RGB): number {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function ratio(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE: RGB = [255, 255, 255];
const light = tokens(':root');
const dark = { ...light, ...tokens(':root.app-dark') };

function contrast(theme: Record<string, string>, text: string, background: string, backdrop: RGB = WHITE) {
  const bg = toRgb(theme[background] ?? background, backdrop);
  return ratio(toRgb(theme[text] ?? text, bg), bg);
}

describe('theme text contrast (WCAG AA, 4.5:1)', () => {
  const cases: Array<[string, Record<string, string>, string, string]> = [
    ['light', light, 'text', 'surface'],
    ['light', light, 'muted', 'surface'],
    ['light', light, 'balance-negative', 'surface'],
    ['light', light, 'balance-positive', 'surface'],
    ['light', light, 'brand-info-text', 'surface'],
    ['light', light, '#1d1d1d', 'brand-info'],
    ['light', light, '#ffffff', 'brand-negative'],
    ['light', light, 'muted', 'transaction-list-item-future'],
    ['light', light, 'balance-negative', 'transaction-list-item-future'],
    ['dark', dark, 'text', 'surface'],
    ['dark', dark, 'muted', 'surface'],
    ['dark', dark, 'balance-negative', 'surface'],
    ['dark', dark, 'balance-positive', 'surface'],
    ['dark', dark, 'brand-info-text', 'surface'],
    ['dark', dark, '#1d1d1d', 'brand-info'],
    ['dark', dark, 'muted', 'transaction-list-item-future'],
    ['dark', dark, 'balance-negative', 'transaction-list-item-future']
  ];

  for (const [theme, tokensForTheme, text, background] of cases) {
    it(`${theme}: --${text} on --${background}`, () => {
      const bgValue = tokensForTheme[background];
      const backdrop: RGB = background === 'surface' ? toRgb(tokensForTheme['page-bg'], WHITE) : WHITE;
      const bg = toRgb(bgValue, backdrop);
      const fg = toRgb(tokensForTheme[text] ?? text, bg);
      expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('keeps the helper honest: pure black on white is 21:1', () => {
    expect(contrast(light, '#000000', '#ffffff')).toBeCloseTo(21, 0);
  });
});
