/**
 * ARC4 with 24-bit keys, as in arc4-decryption-engine: KSA uses
 * key[i mod 3], and a candidate is rejected at the first decrypted byte
 * outside printable ASCII (0x20 to 0x7E), like the fail-fast PRGA.
 */

/** The 77-byte demo ciphertext from arc4-decryption-engine/src/demo.memh. */
export const DEMO_CIPHERTEXT = Uint8Array.from([
  0xee, 0x23, 0x9e, 0x2b, 0xa0, 0x6f, 0xbe, 0x23, 0xb7, 0xbe, 0x21, 0x59, 0xdf, 0xa9, 0xd3, 0x28, 0xda, 0xaa, 0x95,
  0x25, 0x7e, 0x41, 0x11, 0x48, 0x96, 0x32, 0xbe, 0x4b, 0x4d, 0xc1, 0xd9, 0xec, 0xe7, 0x78, 0xed, 0x0d, 0x44, 0x2a,
  0x9c, 0xd9, 0x2b, 0x0a, 0xc2, 0xbc, 0x8d, 0xc2, 0x41, 0xc1, 0x9d, 0x28, 0xd3, 0x2b, 0xdb, 0x9c, 0xe3, 0x23, 0xd4,
  0xfe, 0x6b, 0xdf, 0x83, 0x1c, 0x43, 0x55, 0xd8, 0x81, 0xd4, 0x48, 0x4c, 0x18, 0xfb, 0x64, 0x68, 0x39, 0x3b, 0xff,
  0x20,
]);

export const KEY_SPACE = 1 << 24;

/**
 * Try one key. Returns -1 if every byte decrypts to printable ASCII,
 * otherwise the index of the first byte that did not.
 */
export function tryKey(key: number, ct: Uint8Array, s: Uint8Array): number {
  const k0 = (key >>> 16) & 255;
  const k1 = (key >>> 8) & 255;
  const k2 = key & 255;
  for (let i = 0; i < 256; i++) s[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    const m = i % 3;
    j = (j + s[i] + (m === 0 ? k0 : m === 1 ? k1 : k2)) & 255;
    const t = s[i];
    s[i] = s[j];
    s[j] = t;
  }
  let i = 0;
  j = 0;
  for (let n = 0; n < ct.length; n++) {
    i = (i + 1) & 255;
    j = (j + s[i]) & 255;
    const t = s[i];
    s[i] = s[j];
    s[j] = t;
    const p = ct[n] ^ s[(s[i] + s[j]) & 255];
    if (p < 0x20 || p > 0x7e) return n;
  }
  return -1;
}

/** Decrypt the whole message with a known key. */
export function decrypt(key: number, ct: Uint8Array): string {
  const s = new Uint8Array(256);
  const k = [(key >>> 16) & 255, (key >>> 8) & 255, key & 255];
  for (let i = 0; i < 256; i++) s[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + k[i % 3]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
  }
  let i = 0;
  j = 0;
  let out = '';
  for (const c of ct) {
    i = (i + 1) & 255;
    j = (j + s[i]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
    out += String.fromCharCode(c ^ s[(s[i] + s[j]) & 255]);
  }
  return out;
}

export interface CrackRequest {
  worker: number;
  workers: number;
}

export type CrackMessage =
  | { type: 'progress'; worker: number; tested: number; bytes: number }
  | { type: 'found'; worker: number; key: number; tested: number; bytes: number }
  | { type: 'exhausted'; worker: number; tested: number; bytes: number };
