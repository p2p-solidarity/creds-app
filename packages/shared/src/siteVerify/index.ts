/**
 * Website verification (handoff 2026-12 §16, docs/ref/19 A). A website asks a
 * visitor one question — over 18, a nationality, or human — and gets back yes
 * or no, signed on the visitor's phone. Nothing else crosses: no name, birth
 * date, passport number, npub or stable device key, so two sites cannot match
 * the same person.
 *
 *   page    makes a one-time nostr key + nonce, puts them in
 *           https://creds.id/verify#req=<base64url JSON> (a phone opens it, a
 *           computer shows it as a QR) and listens on relays for a gift wrap
 *           to that key.
 *   phone   shows origin + question, the visitor approves with Face ID, the app
 *           signs the answer with a key attested for THIS answer only (its
 *           challenge is the answer's own random `key`) and gift-wraps it from
 *           a throw-away nostr key to the page's key.
 *   page    unwraps, `verifySiteAnswer`, opens itself. A shop's server checks
 *           the same answer with the same function before it sells anything.
 *
 * Trust: a verified device proof says "a genuine creds app on a real phone
 * signed this". `verified` is true only for that AND a chip that passed
 * passive authentication. The request's origin is what the page claims; the
 * phone cannot check it when the code was shown on a computer, so a server
 * must also check its own nonce. An adult can approve for a minor.
 */
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { z } from 'zod';

import { base64UrlDecode, base64UrlEncode, bytesToUtf8, utf8ToBytes } from '../crypto/base64';
import { bytesToHex } from '../crypto/hex';
import { verifyDeviceProof, deviceProofSchema, type DeviceProof, type DeviceProofTrust } from '../deviceproof/witness';
import { nostrPublicKeyHex, type NostrEvent } from '../nostr/event';
import { createRumor, unwrapGiftWrap, wrapRumor } from '../nostr/giftWrap';
import { err, ok, type Result } from '../types/result';

export const SITE_REQUEST_URL = 'https://creds.id/verify';
export const SITE_ANSWER_TYP = 'creds.site.answer.v1';
/** Rumor kind for the answer inside the gift wrap (application-specific, never published bare). */
export const SITE_ANSWER_KIND = 24_178;
/** A request lives five minutes; clocks may differ by this much. */
export const SITE_REQUEST_TTL_SECONDS = 300;
const SKEW_SECONDS = 120;

const HEX64 = /^[0-9a-f]{64}$/u;
const questionSchema = z.union([z.literal('over18'), z.literal('human'), z.string().regex(/^nationality:[A-Z]{3}$/u)]);
export type SiteQuestion = z.infer<typeof questionSchema>;

/** `https://host[:port]`, or `http://localhost[:port]` for development. A regex, not URL: React Native's URL is partial. */
const ORIGIN_RE = /^(?:https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}|http:\/\/localhost)(?::[0-9]{1,5})?$/u;
const originSchema = z.string().max(253).regex(ORIGIN_RE);

const requestSchema = z
  .object({
    v: z.literal(1),
    q: questionSchema,
    origin: originSchema,
    /** Fresh per request; a server keeps it and accepts one answer for it. */
    nonce: z.string().regex(HEX64),
    /** The page's one-time nostr key (x-only hex): the answer is wrapped to it. */
    pk: z.string().regex(HEX64),
    exp: z.number().int().positive(),
    relays: z.array(z.string().startsWith('wss://').max(200)).min(1).max(4).optional(),
  })
  .strict();
export type SiteRequest = z.infer<typeof requestSchema>;

const answerSchema = z
  .object({
    v: z.literal(1),
    typ: z.literal(SITE_ANSWER_TYP),
    origin: originSchema,
    nonce: z.string().regex(HEX64),
    q: questionSchema,
    answer: z.enum(['yes', 'no', 'declined']),
    chip: z.enum(['passiveAuth', 'simulated', 'unverified', 'none']),
    /** Random per answer: the attested device key is bound to it, so no two answers share a key. */
    key: z.string().regex(HEX64),
    signedAt: z.number().int().positive(),
  })
  .strict();
export type SiteAnswer = z.infer<typeof answerSchema>;

const wireSchema = z.object({ statement: z.string().max(2048), device: deviceProofSchema.nullable() }).strict();
export interface SiteAnswerWire {
  readonly statement: string;
  readonly device: DeviceProof | null;
}

/** The link a page shows or opens. The request rides after `#`, so it never reaches a server. */
export function siteRequestUrl(request: SiteRequest): string {
  return `${SITE_REQUEST_URL}#req=${base64UrlEncode(utf8ToBytes(JSON.stringify(request)))}`;
}

export type SiteRequestFailure = 'malformed' | 'expired';

export function parseSiteRequest(url: string, nowSeconds: number): Result<SiteRequest, SiteRequestFailure> {
  let parsed: SiteRequest;
  try {
    // Plain string work: React Native's URL has no working `hash`.
    if (!url.startsWith(`${SITE_REQUEST_URL}#`)) return err('malformed');
    const fragment = url.slice(SITE_REQUEST_URL.length + 1);
    const encoded = fragment.startsWith('req=') ? fragment.slice('req='.length) : null;
    if (encoded === null || encoded.length > 2048 || !/^[A-Za-z0-9_-]+$/u.test(encoded)) return err('malformed');
    const result = requestSchema.safeParse(JSON.parse(bytesToUtf8(base64UrlDecode(encoded))));
    if (!result.success) return err('malformed');
    parsed = result.data;
  } catch {
    return err('malformed');
  }
  if (parsed.exp < nowSeconds - SKEW_SECONDS || parsed.exp > nowSeconds + SITE_REQUEST_TTL_SECONDS + SKEW_SECONDS) {
    return err('expired');
  }
  return ok(parsed);
}

/** The answer's exact bytes; the device signs this string. */
export function buildSiteAnswer(
  request: SiteRequest,
  args: { readonly answer: SiteAnswer['answer']; readonly chip: SiteAnswer['chip']; readonly key: string; readonly signedAt: number },
): Result<string, 'invalid'> {
  const answer: SiteAnswer = {
    v: 1,
    typ: SITE_ANSWER_TYP,
    origin: request.origin,
    nonce: request.nonce,
    q: request.q,
    answer: args.answer,
    chip: args.chip,
    key: args.key,
    signedAt: args.signedAt,
  };
  return answerSchema.safeParse(answer).success ? ok(JSON.stringify(answer)) : err('invalid');
}

/** Wrap from a throw-away key: the seal's author tells the page nothing about the visitor. */
export function wrapSiteAnswer(wire: SiteAnswerWire, request: SiteRequest, nowSeconds: number): Result<NostrEvent, string> {
  const throwAway = secp256k1.utils.randomSecretKey();
  try {
    const rumor = createRumor(
      { kind: SITE_ANSWER_KIND, tags: [], content: JSON.stringify(wire), created_at: nowSeconds },
      nostrPublicKeyHex(throwAway),
    );
    return wrapRumor(rumor, throwAway, request.pk, { nowSeconds });
  } finally {
    throwAway.fill(0);
  }
}

export function unwrapSiteAnswer(event: unknown, pageScalar: Uint8Array, nowSeconds: number): Result<SiteAnswerWire, 'notAnswer'> {
  const opened = unwrapGiftWrap(event, pageScalar, { nowSeconds });
  if (!opened.ok || opened.value.rumor.kind !== SITE_ANSWER_KIND) return err('notAnswer');
  try {
    const wire = wireSchema.safeParse(JSON.parse(opened.value.rumor.content));
    return wire.success ? ok(wire.data) : err('notAnswer');
  } catch {
    return err('notAnswer');
  }
}

export type SiteAnswerRejection = 'malformed' | 'otherSite' | 'otherRequest' | 'otherQuestion' | 'notCurrent' | 'deviceRejected';

export interface VerifiedSiteAnswer {
  readonly answer: SiteAnswer['answer'];
  /** Signed by an attested creds app on a real phone, from a passport chip that passed passive authentication. */
  readonly verified: boolean;
  readonly signedAt: number;
}

export interface SiteAnswerExpectation {
  readonly origin: string;
  readonly nonce: string;
  readonly q: SiteQuestion;
  /** The request's own expiry; the answer must be signed before it. */
  readonly exp: number;
  readonly nowSeconds: number;
}

type DeviceVerifier = typeof verifyDeviceProof;

/** Exposed for tests that need a device proof to verify; production uses `verifySiteAnswer`. */
export function verifySiteAnswerWith(verifyDevice: DeviceVerifier) {
  return (wire: SiteAnswerWire, expected: SiteAnswerExpectation, trust: DeviceProofTrust): Result<VerifiedSiteAnswer, SiteAnswerRejection> => {
    let answer: SiteAnswer;
    try {
      const parsed = answerSchema.safeParse(JSON.parse(wire.statement));
      if (!parsed.success) return err('malformed');
      answer = parsed.data;
    } catch {
      return err('malformed');
    }
    if (answer.origin !== expected.origin) return err('otherSite');
    if (answer.nonce !== expected.nonce) return err('otherRequest');
    if (answer.q !== expected.q) return err('otherQuestion');
    const earliest = expected.exp - SITE_REQUEST_TTL_SECONDS - SKEW_SECONDS;
    const latest = Math.min(expected.exp, expected.nowSeconds) + SKEW_SECONDS;
    if (answer.signedAt < earliest || answer.signedAt > latest) return err('notCurrent');

    let deviceVerified = false;
    if (wire.device !== null) {
      if (wire.device.platform === 'notary') return err('deviceRejected');
      const checked = verifyDevice(wire.device as Parameters<DeviceVerifier>[0], utf8ToBytes(wire.statement), answer.key, answer.signedAt * 1000, trust);
      if (!checked.ok) return err('deviceRejected');
      deviceVerified = true;
    }
    return ok({
      answer: answer.answer,
      verified: deviceVerified && answer.chip === 'passiveAuth',
      signedAt: answer.signedAt,
    });
  };
}

export const verifySiteAnswer = verifySiteAnswerWith(verifyDeviceProof);

/** A fresh request for `origin`: the page keeps `secret` (hex) and never shows it. */
export function newSiteRequest(
  q: SiteQuestion,
  origin: string,
  nowSeconds: number,
  relays?: readonly string[],
): Result<{ readonly request: SiteRequest; readonly secret: string }, 'invalid'> {
  const secret = secp256k1.utils.randomSecretKey();
  const nonce = bytesToHex(secp256k1.utils.randomSecretKey());
  const request = {
    v: 1 as const,
    q,
    origin,
    nonce,
    pk: nostrPublicKeyHex(secret),
    exp: nowSeconds + SITE_REQUEST_TTL_SECONDS,
    ...(relays === undefined ? {} : { relays: [...relays] }),
  };
  const parsed = requestSchema.safeParse(request);
  return parsed.success ? ok({ request: parsed.data, secret: bytesToHex(secret) }) : err('invalid');
}

export type { DeviceProof };
