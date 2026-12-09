/**
 * The Page names exactly one Nostr key: the one this phone signs with. After
 * an identity switch the old `nostr:npub…` claim must go, or readers that take
 * the first one (the notary, the witness screen) look at the wrong key.
 */
const NOSTR_CLAIM_PREFIX = 'nostr:npub1';

/** `alsoKnownAs` with every Nostr claim replaced by `nostr:<npub>`; other claims keep their order. */
export function withActiveNostrClaim(alsoKnownAs: readonly string[], npub: string): readonly string[] {
  const claim = `nostr:${npub}`;
  const others = alsoKnownAs.filter((entry) => !entry.startsWith(NOSTR_CLAIM_PREFIX));
  const next = [...others, claim];
  const unchanged = next.length === alsoKnownAs.length && alsoKnownAs.filter((e) => e.startsWith(NOSTR_CLAIM_PREFIX)).every((e) => e === claim);
  return unchanged ? alsoKnownAs : next;
}
