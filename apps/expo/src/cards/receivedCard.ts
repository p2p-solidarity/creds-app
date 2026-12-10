import { create } from 'zustand';

import type { NostrPointerClaim } from '@/cards/nostrPointerClaim';
import type {
  BusinessCard,
  Contact,
  ContactSource,
  VerificationStatus,
} from '@solidarity/shared';

export interface ReceivedCardPresentation {
  readonly card: BusinessCard;
  readonly verificationStatus: VerificationStatus;
  readonly source: ContactSource;
  readonly sealedRoute?: string;
  /** Free text that came with the card (a vCard NOTE); saved as the contact's notes. */
  readonly notes?: string;
  /** Sender's verified subscription pointer (signed wires only) — consumed
   *  by the save path's `maybeBootstrapCardSubscription`. */
  readonly nostrPointer?: NostrPointerClaim;
}

interface ReceivedCardState {
  readonly card: BusinessCard | null;
  readonly verificationStatus: VerificationStatus;
  readonly source: ContactSource;
  readonly sealedRoute?: string;
  readonly notes?: string;
  readonly nostrPointer?: NostrPointerClaim;
  readonly present: (presentation: ReceivedCardPresentation) => void;
  readonly dismiss: () => void;
}

export const useReceivedCard = create<ReceivedCardState>((set) => ({
  card: null,
  verificationStatus: 'Unverified',
  source: 'QR Code',
  sealedRoute: undefined,
  nostrPointer: undefined,
  present: ({ card, verificationStatus, source, sealedRoute, notes, nostrPointer }) => {
    set({ card, verificationStatus, source, sealedRoute, notes, nostrPointer });
  },
  dismiss: () => {
    set({
      card: null,
      verificationStatus: 'Unverified',
      source: 'QR Code',
      sealedRoute: undefined,
      notes: undefined,
      nostrPointer: undefined,
    });
  },
}));

export function presentReceivedCard(presentation: ReceivedCardPresentation): void {
  useReceivedCard.getState().present(presentation);
}

export function buildContactFromReceivedCard({
  id,
  card,
  receivedAt,
  verificationStatus,
  source,
  sealedRoute,
  notes,
}: ReceivedCardPresentation & {
  readonly id: string;
  readonly receivedAt: Date;
}): Contact {
  return {
    id,
    businessCard: card,
    receivedAt,
    source,
    tags: [],
    verificationStatus,
    ...(sealedRoute === undefined ? {} : { sealedRoute }),
    ...(notes === undefined ? {} : { notes }),
  };
}
