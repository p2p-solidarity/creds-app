import { useLocalSearchParams } from 'expo-router';
import { createContext, useContext, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

/** iPad and an open iPhone Duo show the list (390pt) and one person side by side (handoff "iPad"). */
export const PEOPLE_SPLIT_MIN_WIDTH = 768;
export const PEOPLE_LIST_WIDTH = 390;

export function usePeopleSplit(): boolean {
  return useWindowDimensions().width >= PEOPLE_SPLIT_MIN_WIDTH;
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
