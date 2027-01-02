// One push (../push.ts; koine/0.4/A02/T03, D4). "Case n" is a row of progress/data/koine-0.4/a02-t03-cases.tsv. What the standards print as examples is theirs, keys among it.

import { createECDH, createPublicKey, randomBytes, verify } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LIMIT_MS, newKeys, seal, send, serviceOf, signer } from '../push.ts';
import { Phone, PushService } from './phones.ts';
import { removeDirs } from './rig.ts';

const APPLE = 'https://web.push.apple.com/sample', CONTACT = 'https://atlas.example';
const service = new PushService();
beforeAll(() => service.start());
afterAll(() => {
  service.stop();
  removeDirs();
});

/** The head and the claims of an `Authorization` by the rules of RFC 8292, once its signature holds. */
function claimsOf(header: string) {
  const [, token, k] = /^vapid t=([\w.-]+), k=([\w-]+)$/.exec(header)!, [head, claims, signature] = token.split('.'), point = Buffer.from(k, 'base64url');
  const key = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: point.subarray(1, 33).toString('base64url'), y: point.subarray(33).toString('base64url') }, format: 'jwk' });
  expect(verify('sha256', Buffer.from(`${head}.${claims}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))).toBe(true);
  return [head, claims].map(part => JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>);
}

describe('a push', () => {
  it('A02/T03, case 50: is sealed as the example of RFC 8291, section 5, byte for byte', () => {
    const to = { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
    expect(seal(Buffer.from('When I grow up, I want to be a watermelon'), to, { privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', salt: 'DGv6ra1nlYgDCS1FRnbzlw' }).toString('base64url')).toBe(
      'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
  });

  it('A02/T03, case 50: whatever it says, the phone opens it; no point of the curve, no secret of 16 bytes and no text too long for one is sealed', () => {
    for (let i = 0; i < 100; i++) {
      const phone = new Phone(APPLE), text = randomBytes(Math.floor((i * 3993) / 99 / 2)).toString('hex');
      expect(phone.open(seal(Buffer.from(text), phone))).toBe(text);
    }
    const phone = new Phone(APPLE), off = Buffer.concat([Buffer.of(4), randomBytes(64)]).toString('base64url');
    for (const bad of [{ ...phone, p256dh: off }, { ...phone, p256dh: phone.p256dh.slice(1) }, { ...phone, auth: 'AAAA' }, { ...phone, auth: `${phone.auth}=` }]) expect(() => seal(Buffer.from('x'), bad)).toThrow();
    expect(() => seal(Buffer.alloc(3994), phone)).toThrow('too long');
  });

  it('A02/T03, case 50: says who sends it as the example of RFC 8292, section 2.4, does', () => {
    const [head, claims] = claimsOf('vapid t=eyJ0eXAiOiJKV1QiLCJhbGciOiJFUzI1NiJ9.eyJhdWQiOiJodHRwczovL3B1c2guZXhhbXBsZS5uZXQiLCJleHAiOjE0NTM1MjM3NjgsInN1YiI6Im1haWx0bzpwdXNoQGV4YW1wbGUuY29tIn0.'
      + 'i3CYb7t4xfxCDquptFOepC9GAu_HLGkMlMuCGSK2rpiUfnK9ojFwDXb1JrErtmysazNjjvW2L9OkSSHzvoD1oA, k=BA1Hxzyi1RUM1b5wjxsn7nGxAszw2u61m164i3MrAIxHF6YK5h4SDYic-dRuU_RCPCfA5aq9ojSwk5Y2EmClBPs');
    for (let i = 0; i < 20; i++) {
      const ours = claimsOf(signer(CONTACT, newKeys(), () => 1_800_000_000_000)(new URL(APPLE)));
      expect(ours).toEqual([head, { aud: 'https://web.push.apple.com', exp: 1_800_043_200, sub: CONTACT }]);
      expect(Object.keys(ours[1])).toEqual(Object.keys(claims));
    }
  });

  it('A02/T03, case 48: is signed once an hour for each service', () => {
    let now = 1_800_000_000_000;
    const keys = newKeys(), sign = signer(CONTACT, keys, () => now), google = new URL('https://fcm.googleapis.com/x'), first = sign(new URL(APPLE));
    expect(first.endsWith(`, k=${keys.publicKey}`)).toBe(true);
    for (const later of [1, 1_800_000, 3_599_999]) {
      now = 1_800_000_000_000 + later;
      expect(sign(new URL(`${APPLE}/other`))).toBe(first);
    }
    expect(claimsOf(sign(google))[1]).toMatchObject({ aud: 'https://fcm.googleapis.com' });
    now = 1_800_003_600_000;
    expect(claimsOf(sign(new URL(APPLE)))[1]).toMatchObject({ exp: 1_800_046_800 });
  });

  it('A02/T03, case 49: goes to the three services and nowhere else', () => {
    for (const yes of [APPLE, 'https://fcm.googleapis.com/fcm/send/a:b-c_d', 'https://updates.push.services.mozilla.com/wpush/v2/gA=']) expect(serviceOf(yes).href).toBe(yes);
    for (const no of ['http://web.push.apple.com/Q', 'https://web.push.apple.com:8443/Q', 'https://web.push.apple.com:443/Q', 'https://u:p@web.push.apple.com/Q', 'https://u@web.push.apple.com/Q', 'https://web.push.apple.com.evil.example/Q',
      'https://evilpush.apple.com/', 'https://push.apple.com/', 'https://push.apple.com.evil/', 'https://xfcm.googleapis.com/', 'https://fcm.googleapis.com@evil.example/', 'https://fcm.googleapis.com.evil.example/', 'https://a.fcm.googleapis.com/',
      'https://evil.example/#.push.apple.com', 'https://evil.example\\.push.apple.com/', 'https://evil.example/.push.apple.com', 'HTTPS://WEB.PUSH.APPLE.COM/Q', ' https://web.push.apple.com/Q', 'https://web.push.apple.com/Q\n', 'https://web.push.apple.com./Q',
      'https://127.0.0.1/', 'https://localhost/', 'https://[::1]/', 'file:///etc/passwd', 'web.push.apple.com', '']) expect(() => serviceOf(no), no).toThrow('not the address of a push service');
  });

  it('A02/T03, case 46: has what the services want in its headers, follows no redirect, and reads no more of an answer than its status', async () => {
    const to = new URL(APPLE), never = new AbortController().signal, body = seal(Buffer.from('x'), new Phone(APPLE));
    for (const status of [201, 302, 403, 404, 410, 413, 429, 500]) {
      service.answers = (_, res) => void res.writeHead(status, { location: 'https://evil.example/', 'retry-after': '30' }).write('.'); // and never ends
      expect(await send(to, body, 'vapid x', never, service.reach), String(status)).toEqual({ status, after: '30' });
    }
    expect(service.got.map(p => p.url)).toEqual(Array.from({ length: 8 }, () => APPLE));
    expect(service.got[0].headers).toEqual({ host: 'web.push.apple.com', ttl: '3600', urgency: 'high', authorization: 'vapid x', 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', 'content-length': String(body.length), connection: 'close' });
    expect(service.got[0].body).toEqual(body);
  });

  it('A02/T03, case 46: is over when its time is, whether nothing is answered, or the head of an answer byte by byte; nor is it given to another certificate', async () => {
    const to = new URL(APPLE), body = seal(Buffer.from('x'), new Phone(APPLE)), drips: NodeJS.Timeout[] = [];
    expect(LIMIT_MS).toBe(10_000);
    for (const how of ['nothing', 'byte by byte'] as const) {
      let there = () => {};
      const arrives = new Promise<void>(resolve => (there = resolve)), limit = new AbortController();
      service.answers = (_, res) => {
        const head = 'HTTP/1.1 201 Created\r\nx-sample: '.split('');
        if (how === 'byte by byte') drips.push(setInterval(() => res.socket!.write(head.shift() ?? 'x'), 2));
        there();
      };
      const sent = send(to, body, 'x', limit.signal, service.reach), ended = expect(sent, how).rejects.toMatchObject({ name: 'AbortError' });
      await arrives;
      await new Promise(resolve => setTimeout(resolve, 50));
      limit.abort();
      await ended;
    }
    drips.forEach(clearInterval);
    const { ca: _, ...other } = service.reach;
    await expect(send(to, body, 'x', new AbortController().signal, other)).rejects.toMatchObject({ cause: { code: expect.stringMatching(/CERT|SIGNED/) } });
  });

  it('has keys that are a pair, of the lengths that a browser and the standard want', () => {
    for (let i = 0; i < 300; i++) {
      const { publicKey, privateKey } = newKeys(), pair = createECDH('prime256v1');
      pair.setPrivateKey(privateKey, 'base64url');
      expect([pair.getPublicKey('base64url'), publicKey.length, privateKey.length]).toEqual([publicKey, 87, 43]);
    }
  });
});
