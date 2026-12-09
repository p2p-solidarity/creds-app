import { describe, expect, it } from 'bun:test';

import { contactQrToCard } from '../../src/scan/contactQr';

// #38: a paper card's vCard QR becomes an unverified card; links pass the https guard.
describe('contactQrToCard', () => {
  it('keeps one phone and email on the card and the rest, plus unsafe links, in the notes', () => {
    const r = contactQrToCard(
      [
        'BEGIN:VCARD',
        'FN:Taro Yamada',
        'TEL:+81 90 1111 2222',
        'TEL:+81 3 3333 4444',
        'EMAIL:not-an-email',
        'EMAIL:taro@example.com',
        'URL:https://example.com/taro',
        'URL:http://192.168.0.1/admin',
        'NOTE:Met at the meetup',
        'END:VCARD',
      ].join('\n'),
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.card.name).toBe('Taro Yamada');
    expect(r.card.phone).toBe('+81 90 1111 2222');
    expect(r.card.email).toBe('taro@example.com');
    expect(r.card.socialNetworks.map((s) => s.url)).toEqual(['https://example.com/taro']);
    expect(r.notes).toBe('Met at the meetup\n+81 3 3333 4444\nnot-an-email\nhttp://192.168.0.1/admin');
  });

  it('reports a broken card instead of saving anything', () => {
    expect(contactQrToCard('BEGIN:VCARD\nFN:x')).toEqual({ ok: false, error: 'malformed' });
  });
});
