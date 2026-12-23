/** The code on the Present screen: signed when the picks change, replaced before it runs out. */
import { useEffect, useState } from 'react';
import type { ShownProofKind } from '@solidarity/shared';

import { signShownProof, type ShownProofFailure, type ShownProofOnScreen } from './showProof';

/** On screen this long; readers accept a code for a little longer (`SHOWN_PROOF_TTL_SECONDS`). */
export const SHOWN_PROOF_SHOW_SECONDS = 50;

export type ShownProofCodeState =
  | { readonly kind: 'signing' }
  | ({ readonly kind: 'ready' } & ShownProofOnScreen)
  | { readonly kind: 'error'; readonly reason: ShownProofFailure };

export function useShownProofCode(
  chosen: readonly ShownProofKind[],
  allowUnsigned: boolean,
): { readonly state: ShownProofCodeState; readonly remaining: number } {
  const key = chosen.join(',');
  const [state, setState] = useState<ShownProofCodeState>({ kind: 'signing' });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (key === '') return undefined;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sign = (): void => {
      void signShownProof(key.split(',') as ShownProofKind[], { allowUnsigned }).then((result) => {
        if (!live) return;
        setNow(Date.now());
        setState(result.ok ? { kind: 'ready', ...result.value } : { kind: 'error', reason: result.error });
        if (result.ok) timer = setTimeout(sign, SHOWN_PROOF_SHOW_SECONDS * 1000);
      });
    };
    setState({ kind: 'signing' });
    sign();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, allowUnsigned]);

  const ticking = state.kind === 'ready' && key !== '';
  useEffect(() => {
    if (!ticking) return undefined;
    const tick = setInterval(() => { setNow(Date.now()); }, 1000);
    return () => { clearInterval(tick); };
  }, [ticking]);

  const remaining = state.kind === 'ready' ? Math.max(0, Math.min(SHOWN_PROOF_SHOW_SECONDS, SHOWN_PROOF_SHOW_SECONDS - (Math.floor(now / 1000) - state.signedAt))) : 0;
  return { state, remaining };
}
