/**
 * Google's attestation status list keys serials two ways: older entries in
 * decimal (19–20 digits), newer ones in lowercase hex (32 chars). Our x509
 * parser gives `serial.toString(16)`, so a decimal key that isn't converted
 * never matches and that revoked key still counts (found 2026-12-10: 995 of
 * 1850 live entries are decimal).
 */
import { describe, expect, test } from 'bun:test';

import { revokedSerialSet } from '../../src/witness/revocationList';

describe('revokedSerialSet', () => {
  test('a decimal serial matches the hex form the x509 parser produces', () => {
    const set = revokedSerialSet(['6681152659205225093']);
    expect(set.has(BigInt('6681152659205225093').toString(16))).toBe(true);
  });

  test('a hex serial is kept as is, lowercased', () => {
    const set = revokedSerialSet(['12484E4503EE2B493B64C0D1748419D5']);
    expect(set.has('12484e4503ee2b493b64c0d1748419d5')).toBe(true);
  });

  test('a 32-char hex serial made only of digits is not read as decimal alone', () => {
    const allDigitsHex = '12345678901234567890123456789012';
    expect(revokedSerialSet([allDigitsHex]).has(allDigitsHex)).toBe(true);
  });

  test('junk keys are dropped, not thrown on', () => {
    expect(revokedSerialSet(['', 'not-a-serial', 'zz']).size).toBe(0);
  });
});
