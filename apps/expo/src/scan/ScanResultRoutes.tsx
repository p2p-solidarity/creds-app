/**
 * Opens the result screen when a scan or a link fills one of the result stores.
 * Mounted beside the root stack, so a link that launched the app waits for the
 * stack to exist. From the camera the result takes its place: closing it goes
 * back to where the scan started.
 */
import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useReceivedCard } from '@/cards/receivedCard';

import { useVerifiedPageResult } from './verifiedPageResult';

export function ScanResultRoutes(): null {
  // A new object per code or link; a retry keeps the one it has.
  const page = useVerifiedPageResult((s) => s.source);
  const card = useReceivedCard((s) => s.card);
  const pathname = usePathname();
  const at = useRef(pathname);
  useEffect(() => { at.current = pathname; }, [pathname]);

  useEffect(() => { if (page !== null) open('/scan/page', at.current); }, [page]);
  useEffect(() => { if (card !== null) open('/scan/card', at.current); }, [card]);
  return null;
}

function open(href: Href, from: string): void {
  if (from === href) return;
  if (from === '/scan') router.replace(href);
  else router.push(href);
}
