/**
 * Keys of Google's Android attestation status list, as the set the shared
 * verifier matches `Certificate.serial` (lowercase hex, no leading zeros)
 * against. Google keys older entries in decimal and newer ones in hex; an
 * all-digit key could be either, so both readings go in — a revocation list
 * may over-match, never under-match.
 */
export function revokedSerialSet(keys: readonly string[]): ReadonlySet<string> {
  const out = new Set<string>();
  for (const raw of keys) {
    const key = raw.trim().toLowerCase();
    if (/^[0-9a-f]+$/u.test(key)) out.add(key.replace(/^0+(?=.)/u, ''));
    if (/^[0-9]+$/u.test(key)) out.add(BigInt(key).toString(16));
  }
  return out;
}
