import { useLocalSearchParams } from 'expo-router';
import { createContext, useContext, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * A wide window shows the list and one person side by side (handoff "iPad").
 * iPad (768pt and up) gives the list 390pt. An open iPhone Duo is 669pt wide
 * (closed: 466 x 678), so there the list takes 44% and the person keeps a
 * phone's width (375pt). Decided by the window, never by the device, so an
 * iPad window made narrow goes back to one column.
 */
const PEOPLE_SPLIT_MIN_WIDTH = 640;
const PEOPLE_LIST_WIDTH = 390;
const PEOPLE_LIST_WIDE_FROM = 768;

export function usePeopleSplit(): boolean {
  return useWindowDimensions().width >= PEOPLE_SPLIT_MIN_WIDTH;
}

export function usePeopleListWidth(): number {
  const { width } = useWindowDimensions();
  return width >= PEOPLE_LIST_WIDE_FROM ? PEOPLE_LIST_WIDTH : Math.round(width * 0.44);
}

/** Which person the right pane shows; the routes it embeds read their params from here instead of the URL. */
export type PeopleSelection =
  | { readonly kind: 'page'; readonly did: string }
  | { readonly kind: 'declared'; readonly id: string }
  | { readonly kind: 'contact'; readonly id: string; readonly name?: string };

const EmbeddedParams = createContext<Readonly<Record<string, string | undefined>> | null>(null);

export function EmbeddedDetail({ params, children }: { readonly params: Readonly<Record<string, string | undefined>>; readonly children: ReactNode }): ReactNode {
  return <EmbeddedParams.Provider value={params}>{children}</EmbeddedParams.Provider>;
}

/** Route params, or the split pane's when the screen is embedded there. */
export function useDetailParams<T extends Record<string, string | undefined>>(): T {
  const routeParams = useLocalSearchParams<T>();
  const embedded = useContext(EmbeddedParams);
  return (embedded ?? routeParams) as T;
}

/** In the split pane there is nothing to go back to: the list stays beside it. */
export function useIsEmbeddedDetail(): boolean {
  return useContext(EmbeddedParams) !== null;
}
