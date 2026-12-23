/**
 * The lightness of what sits under the floating tab bar, per tab.
 *
 * A Page wears the palette its owner chose and a metal Present ground is dark
 * whatever the app theme, so the chrome floating over them (tab bar, header
 * buttons, the Present button) follows that surface, not the system scheme.
 * A tab that paints app-themed ground reports nothing and the bar follows the
 * system, as before.
 */
import { useEffect } from 'react';
import { create } from 'zustand';

import type { ThemeScheme } from '@/constants/Colors';
import { readableTextOn, ON_LIGHT } from '@/components/themed/contrast';

import type { PRIMARY_TABS } from './primaryTabs';

export type PrimaryTabRoute = (typeof PRIMARY_TABS)[number]['route'];

interface TabSurfaceState {
  /** Keyed by the tab's route name (`PRIMARY_TABS[].route`). */
  readonly byRoute: Readonly<Record<string, ThemeScheme>>;
}

export const useTabSurfaceStore = create<TabSurfaceState>(() => ({ byRoute: {} }));

/** Report `scheme` for `route` while the caller is mounted; `null` = app theme. */
export function useTabSurface(route: PrimaryTabRoute, scheme: ThemeScheme | null): void {
  useEffect(() => {
    if (scheme === null) return;
    useTabSurfaceStore.setState((state) => ({ byRoute: { ...state.byRoute, [route]: scheme } }));
    return () => {
      useTabSurfaceStore.setState((state) => {
        const { [route]: _gone, ...rest } = state.byRoute;
        return { byRoute: rest };
      });
    };
  }, [route, scheme]);
}

/** The scheme the bar draws in: the tab's surface if it has one, else the app's. */
export function tabBarScheme(surface: ThemeScheme | undefined, app: ThemeScheme): ThemeScheme {
  return surface ?? app;
}

/** A ground is dark when the ink drawn on it is light. */
export function surfaceSchemeForInk(ink: string): ThemeScheme {
  return readableTextOn(ink) === ON_LIGHT ? 'dark' : 'light';
}
