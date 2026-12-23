/**
 * What `app/scan/page.tsx` is showing. Filling this store is what opens that
 * screen (`ScanResultRoutes`), so a Page opens the same way from the scanner
 * and from a link that arrives while the app is anywhere else.
 */
import { create } from 'zustand';

import type { VerifiedPageResult } from './verifiedPageHandler';

export interface PageSource {
  /** What the code or link pointed at (`creds.id/name`); null for a self-contained code. */
  readonly address: string | null;
  /** From the camera, so a failure can offer to scan again. */
  readonly scanned: boolean;
}

interface VerifiedPageResultState {
  readonly result: VerifiedPageResult | null;
  /** The Page is being fetched and nothing verified can be shown yet. */
  readonly resolving: boolean;
  readonly source: PageSource | null;
  /** Fetch the same address again; null when there was nothing to fetch. */
  readonly retry: (() => void) | null;
  /** Bumped by every present/dismiss, so a late relay answer can tell it lost the screen. */
  readonly ticket: number;
  readonly dismiss: () => void;
}

export const useVerifiedPageResult = create<VerifiedPageResultState>((set, get) => ({
  result: null,
  resolving: false,
  source: null,
  retry: null,
  ticket: 0,
  dismiss: () => {
    set({ result: null, resolving: false, source: null, retry: null, ticket: get().ticket + 1 });
  },
}));

export function presentVerifiedPageResult(result: VerifiedPageResult, scanned: boolean): void {
  useVerifiedPageResult.setState((s) => ({
    result,
    resolving: false,
    source: { address: null, scanned },
    retry: null,
    ticket: s.ticket + 1,
  }));
}

/**
 * Open the screen loading, show the first relay's verified Page, then the final
 * verdict. Once the screen is closed or another code is presented this run
 * does nothing — a slow relay never reopens what the user already closed.
 * `resolve` must not throw.
 */
export function resolveVerifiedPage(
  source: PageSource,
  resolve: (onInterim: (result: VerifiedPageResult) => void) => Promise<VerifiedPageResult>,
): void {
  const run = (): void => {
    const ticket = useVerifiedPageResult.getState().ticket + 1;
    useVerifiedPageResult.setState({ result: null, resolving: true, source, retry: run, ticket });
    const present = (result: VerifiedPageResult): void => {
      if (useVerifiedPageResult.getState().ticket !== ticket) return;
      useVerifiedPageResult.setState({ result, resolving: false });
    };
    void resolve(present).then(present);
  };
  run();
}
