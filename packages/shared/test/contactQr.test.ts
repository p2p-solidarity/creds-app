/**
 * #38: contact QR codes printed on paper business cards (vCard 2.1/3.0/4.0,
 * MECARD). Failure modes listed first: oversized, missing BEGIN/END, empty
 * card, folded lines, escapes, 4.0 `tel:` URIs and grouped properties,
 * quoted-printable 2.1, MECARD escapes, missing name fields.
 */
import { describe, expect, it } from 'bun:test';

import { MAX_CONTACT_QR_LENGTH, parseContactQr } from '../src/vcf/qr';

const ok = (text: string) => {
  const r = parseContactQr(text);
  if (!r.ok) throw new Error(`expected ok, got ${r.error}`);
  return r.value;
};

describe('parseContactQr — vCard', () => {
  it('reads the 3.0 fields a paper card carries', () => {
    const card = ok(
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:Yamada;Taro;;;',
        'FN:Taro Yamada',
        'ORG:Acme Inc.;R&D',
        'TITLE:Engineer',
        'TEL;TYPE=CELL:+81 90 1234 5678',
        'TEL;TYPE=WORK:+81 3 1234 5678',
        'EMAIL;TYPE=INTERNET:taro@example.com',
        'URL:https://example.com/taro',
        'NOTE:Met at the meetup',
        'PHOTO;ENCODING=b;TYPE=JPEG:AAAA',
        'END:VCARD',
      ].join('\r\n'),
    );
    expect(card).toEqual({
      fullName: 'Taro Yamada',
      organization: 'Acme Inc. R&D',
      title: 'Engineer',
      phones: ['+81 90 1234 5678', '+81 3 1234 5678'],
      emails: ['taro@example.com'],
      urls: ['https://example.com/taro'],
      note: 'Met at the meetup',
    });
  });

  it('reads 4.0: lowercase names, tel: URIs and grouped properties', () => {
    const card = ok(
      [
        'begin:vcard',
        'version:4.0',
        'fn:Ana Lima',
        'tel;value=uri;type=cell:tel:+55-11-5555-0100',
        'item1.URL:https://ana.example',
        'item1.X-ABLabel:site',
        'end:vcard',
      ].join('\n'),
    );
    expect(card.fullName).toBe('Ana Lima');
    expect(card.phones).toEqual(['+55-11-5555-0100']);
    expect(card.urls).toEqual(['https://ana.example']);
  });

  it('unfolds continuation lines (space or tab, CRLF or LF)', () => {
    const card = ok('BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Very Long\r\n  Name\r\nNOTE:one\n\ttwo\r\nEND:VCARD');
    expect(card.fullName).toBe('Very Long Name');
    expect(card.note).toBe('onetwo');
  });

  it('unescapes \\n \\, \\; and \\\\', () => {
    const card = ok('BEGIN:VCARD\nVERSION:3.0\nFN:A\\, B\nNOTE:line1\\nline2\\Nline3 \\; semi \\\\ slash\nEND:VCARD');
    expect(card.fullName).toBe('A, B');
    expect(card.note).toBe('line1\nline2\nline3 ; semi \\ slash');
  });

  it('decodes 2.1 quoted-printable UTF-8', () => {
    const card = ok(
      'BEGIN:VCARD\nVERSION:2.1\nN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=E5=B1=B1=E7=94=B0;=E5=A4=AA=E9=83=8E\nEND:VCARD',
    );
    expect(card.fullName).toBe('太郎 山田');
  });

  it('names the card from N, then ORG, when FN is missing', () => {
    expect(ok('BEGIN:VCARD\nN:Doe;Jane\nEND:VCARD').fullName).toBe('Jane Doe');
    expect(ok('BEGIN:VCARD\nORG:Acme\nTEL:1\nEND:VCARD').fullName).toBe('Acme');
  });

  it('takes the first card when a QR holds two', () => {
    expect(ok('BEGIN:VCARD\nFN:One\nEND:VCARD\nBEGIN:VCARD\nFN:Two\nEND:VCARD').fullName).toBe('One');
  });

  it('rejects malformed, empty and oversized payloads', () => {
    expect(parseContactQr('BEGIN:VCARD\nFN:No end')).toEqual({ ok: false, error: 'malformed' });
    expect(parseContactQr('FN:No begin\nEND:VCARD')).toEqual({ ok: false, error: 'malformed' });
    expect(parseContactQr('BEGIN:VCARD\nVERSION:3.0\nEND:VCARD')).toEqual({ ok: false, error: 'empty' });
    expect(parseContactQr('BEGIN:VCARD\nFN:x\nNOTE:' + 'a'.repeat(MAX_CONTACT_QR_LENGTH) + '\nEND:VCARD')).toEqual({
      ok: false,
      error: 'tooLarge',
    });
  });
});

describe('parseContactQr — MECARD', () => {
  it('reads N (family,given), TEL, EMAIL, URL, NOTE, ORG with escapes', () => {
    const card = ok('MECARD:N:Doe,John;TEL:+1 555 0100;EMAIL:john@example.com;URL:https\\://john.example;NOTE:hi\\; there;ORG:Acme;;');
    expect(card).toEqual({
      fullName: 'John Doe',
      organization: 'Acme',
      phones: ['+1 555 0100'],
      emails: ['john@example.com'],
      urls: ['https://john.example'],
      note: 'hi; there',
    });
  });

  it('rejects a MECARD with nothing in it', () => {
    expect(parseContactQr('MECARD:;;')).toEqual({ ok: false, error: 'empty' });
  });
});
