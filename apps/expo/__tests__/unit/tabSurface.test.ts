import { describe, expect, it } from 'bun:test';

import { CardFinishColors, CardMetalColors, Colors, colorFor } from '@/constants/Colors';
import { themeColorsFor } from '@/constants/useThemeColors';
import { surfaceSchemeForInk, tabBarScheme } from '@/navigation/tabSurface';

describe('tab surface', () => {
  it('reads every card finish as a dark ground and the marker ground as light', () => {
    // The lettering `finishPalette` draws on each finish.
    for (const ink of [CardMetalColors.etch, CardFinishColors.blackTitanium.etch, CardFinishColors.brass.etch, CardFinishColors.creds.ink]) {
      expect(surfaceSchemeForInk(ink)).toBe('dark');
    }
    expect(surfaceSchemeForInk(colorFor('markerInk', 'light'))).toBe('light');
  });

  it("draws the bar in the tab's surface scheme when it has one, else the app's", () => {
    expect(tabBarScheme('light', 'dark')).toBe('light');
    expect(tabBarScheme('dark', 'light')).toBe('dark');
    expect(tabBarScheme(undefined, 'dark')).toBe('dark');
    expect(tabBarScheme(undefined, 'light')).toBe('light');
  });
});

describe('colours for a given scheme', () => {
  it('resolves a token for the scheme asked, whatever the app theme', () => {
    expect(colorFor('text1', 'dark')).toBe(Colors.text1Dark);
    expect(colorFor('text1', 'light')).not.toBe(colorFor('text1', 'dark'));
    // No dark variant: the light value in both.
    expect(colorFor('markerInk', 'dark')).toBe(colorFor('markerInk', 'light'));
  });

  it('gives chrome on a dark ground the dark set', () => {
    const dark = themeColorsFor('dark');
    expect(dark.scheme).toBe('dark');
    expect(dark.invertedButtonBg).toBe(colorFor('invertedButtonBg', 'dark'));
    expect(dark.primaryBlue).toBe(colorFor('primaryBlue', 'dark'));
    expect(themeColorsFor('light').pageBg).toBe(colorFor('pageBg', 'light'));
    expect(themeColorsFor('dark')).toBe(dark);
  });
});
