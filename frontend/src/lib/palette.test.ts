import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

const palette: Record<string, string> = Object.fromEntries(
  [...css.matchAll(/--c-([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]),
);

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function luminance(hex: string) {
  const [r, g, b] = channels(hex).map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

function apcaY(hex: string) {
  const [r, g, b] = channels(hex);
  const y = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
  return y < 0.022 ? y + (0.022 - y) ** 1.414 : y;
}

function apca(text: string, background: string) {
  const t = apcaY(text);
  const b = apcaY(background);
  if (Math.abs(b - t) < 0.0005) return 0;
  if (b > t) {
    const s = (b ** 0.56 - t ** 0.57) * 1.14;
    return s < 0.1 ? 0 : (s - 0.027) * 100;
  }
  const s = (b ** 0.65 - t ** 0.62) * 1.14;
  return s > -0.1 ? 0 : (s + 0.027) * 100;
}

function oklabLightness(hex: string) {
  const [r, g, b] = channels(hex).map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
}

function lightnessStar(hex: string) {
  const y = luminance(hex);
  return y <= 216 / 24389 ? (y * 24389) / 27 : 116 * Math.cbrt(y) - 16;
}

function mix(hex: string, under: string, amount: number) {
  const top = channels(hex);
  const bottom = channels(under);
  return `#${top.map((value, i) => Math.round((amount * value + (1 - amount) * bottom[i]) * 255).toString(16).padStart(2, '0')).join('')}`;
}

const fade = Number(/--fade:\s*([0-9.]+)/.exec(css)?.[1]);

const surfaces = ['bg', 'panel', 'panel-2', 'raised'];
const textColors = Object.keys(palette).filter((name) =>
  /^(fg|accent$|write|read|both|signal|easy|medium|hard|active|compare|found|bad|water|kw|str|num|comment|type|p\d)/.test(name),
);

describe('the palette', () => {
  it('is one dark palette, with no themes to switch', () => {
    expect(css).toContain('color-scheme: dark');
    expect(css).not.toContain('data-theme');
    expect(css).not.toContain('prefers-color-scheme');
    expect(html).not.toContain('data-theme');
  });

  it('measures APCA like the reference implementation', () => {
    expect(apca('#d3dada', '#1b2022')).toBeCloseTo(-81.3, 1);
  });

  it('keeps the page ground deep, between L* 2 and 7', () => {
    expect(lightnessStar(palette.bg)).toBeGreaterThanOrEqual(2);
    expect(lightnessStar(palette.bg)).toBeLessThanOrEqual(7);
  });

  it('raises surfaces by making them lighter, in order', () => {
    const levels = surfaces.map((name) => oklabLightness(palette[name]));
    expect([...levels].sort((a, b) => a - b)).toEqual(levels);
  });

  it.each(surfaces)('keeps body text at APCA Lc 90 or more on %s, without pure white', (surface) => {
    expect(Math.abs(apca(palette.fg, palette[surface]))).toBeGreaterThanOrEqual(90);
    expect(palette.fg).not.toBe('#ffffff');
  });

  it.each(surfaces)('keeps secondary text at Lc 74 or more and muted text at Lc 54 or more on %s', (surface) => {
    expect(Math.abs(apca(palette['fg-2'], palette[surface]))).toBeGreaterThanOrEqual(74);
    expect(Math.abs(apca(palette['fg-3'], palette[surface]))).toBeGreaterThanOrEqual(54);
  });

  it('keeps links readable inside prose, at Lc 68 or more', () => {
    expect(Math.abs(apca(palette.accent, palette.bg))).toBeGreaterThanOrEqual(68);
  });

  it('keeps every text colour at 4.5:1 or more on every surface', () => {
    expect(textColors.length).toBeGreaterThan(20);
    for (const name of textColors) {
      for (const surface of surfaces) {
        expect(contrast(palette[name], palette[surface]), `${name} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps text on filled buttons readable', () => {
    for (const fill of ['accent', 'write', 'both', 'signal', 'easy', 'medium', 'hard']) {
      expect(contrast(palette['accent-ink'], palette[fill]), fill).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps the values in faded cells at 4.5:1', () => {
    expect(fade).toBeGreaterThan(0);
    expect(fade).toBeLessThan(1);
    const cell = mix(palette.raised, palette.panel, fade);
    for (const ink of ['fg', 'fg-2']) expect(contrast(mix(palette[ink], palette.panel, fade), cell), ink).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps strong lines visible against the ground, at 3:1', () => {
    expect(contrast(palette['line-strong'], palette.bg)).toBeGreaterThanOrEqual(3);
  });

  it('separates the two figure inks and green by lightness, not only by hue', () => {
    const inks = ['write', 'read', 'both'].map((name) => [name, oklabLightness(palette[name])] as const);
    for (const [a, la] of inks) {
      for (const [b, lb] of inks) {
        if (a < b) expect(Math.abs(la - lb), `${a} and ${b}`).toBeGreaterThanOrEqual(0.05);
      }
    }
  });

  it('draws the tab icon in the ground and the two figure inks', () => {
    const icon = decodeURIComponent(/rel="icon" href="data:image\/svg\+xml,([^"]+)"/.exec(html)?.[1] ?? '');
    for (const name of ['bg', 'write', 'read']) expect(icon, name).toContain(palette[name]);
    expect(icon.match(/#[0-9a-f]{6}/g)?.every((hex) => Object.values(palette).includes(hex))).toBe(true);
  });
});
