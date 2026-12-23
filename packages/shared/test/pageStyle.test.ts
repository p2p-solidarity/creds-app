import { describe, expect, test } from 'bun:test';

import {
  PAGE_TEMPLATES,
  publicPageAppearanceSchema,
  resolvePageFace,
  resolvePagePalette,
  stableJSON,
  withPageFace,
  withPagePalette,
  type PublicPageAppearance,
} from '../src';

const old = (patch: Partial<PublicPageAppearance> = {}): PublicPageAppearance => ({
  template: 'cream',
  font: 'sans',
  background: 'cream',
  customBackground: null,
  showBrand: true,
  footerText: '',
  ...patch,
});

describe('old Pages resolve to the new style', () => {
  test('each of the eight templates maps as decided 2026-12-23', () => {
    const native = { cream: 'cream', ink: 'ink', journal: 'cream', gradient: 'cream', night: 'ink', mint: 'mint', sun: 'cream', minimal: 'white' } as const;
    const resolved = Object.fromEntries(
      PAGE_TEMPLATES.map((template) => [template, resolvePagePalette(old({ template, background: native[template] }))])
    );
    expect(resolved).toEqual({
      cream: 'butter', journal: 'butter', sun: 'butter', ink: 'night', night: 'night', gradient: 'sky', mint: 'blue', minimal: 'white',
    });
  });

  test('old fonts show as the decided faces', () => {
    expect(resolvePageFace('mono')).toBe('sans');
    expect(resolvePageFace('mincho')).toBe('serif');
    expect(resolvePageFace('rounded')).toBe('rounded');
  });

  test('a background override or custom colour takes the nearest palette', () => {
    expect(resolvePagePalette(old({ background: 'rose' }))).toBe('pink');
    expect(resolvePagePalette(old({ customBackground: '#101018' }))).toBe('night');
    expect(resolvePagePalette(old({ customBackground: '#C8D0F0' }))).toBe('blue');
  });
});

describe('writers stay readable by older Apps unless a new option is used', () => {
  test('re-picking what a Page already shows changes nothing on the wire', () => {
    const journal = old({ template: 'journal', font: 'mono' });
    expect(stableJSON(withPageFace(withPagePalette(journal, 'butter'), 'sans'))).toBe(stableJSON(journal));
  });

  test('palettes with an old template write only old keys', () => {
    const sky = withPagePalette(old(), 'sky');
    expect(sky).toEqual(old({ template: 'gradient' }));
    expect(resolvePagePalette(sky)).toBe('sky');
  });

  test('pink needs the new key, and leaving pink drops it', () => {
    const pink = withPagePalette(old({ template: 'ink', background: 'ink' }), 'pink');
    expect(pink.palette).toBe('pink');
    expect(publicPageAppearanceSchema.safeParse(pink).success).toBe(true);
    const night = withPagePalette(pink, 'night');
    expect('palette' in night).toBe(false);
    expect(resolvePagePalette(night)).toBe('night');
  });
});

describe('schema', () => {
  test('accepts every new key', () => {
    const page = old({
      font: 'classic',
      palette: 'pink',
      cover: { art: 'island' },
      avatarShape: 'square',
      button: { title: '合作邀約', url: 'https://example.com/hire' },
      icons: 'mono',
    });
    expect(publicPageAppearanceSchema.safeParse(page).success).toBe(true);
  });

  test('rejects a button that is not a web link and unknown values', () => {
    for (const bad of [
      { button: { title: 'Go', url: 'javascript:alert(1)' } },
      { button: { title: '', url: 'https://example.com' } },
      { palette: 'teal' },
      { cover: { art: 'island', image: 'https://example.com/x.jpg' } },
      { avatarShape: 'round' },
      { icons: 'brand' },
    ]) {
      expect(publicPageAppearanceSchema.safeParse({ ...old(), ...bad }).success).toBe(false);
    }
  });
});
