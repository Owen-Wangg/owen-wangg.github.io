/**
 * One "core": tests keys worker, worker + workers, worker + 2·workers, ...,
 * the same split parallelcrack.sv uses (core i tests i, i + 24, i + 48, ...).
 */
import { DEMO_CIPHERTEXT, KEY_SPACE, tryKey, type CrackMessage, type CrackRequest } from './arc4';

interface WorkerScope {
  postMessage(message: CrackMessage): void;
  onmessage: ((event: MessageEvent<CrackRequest>) => void) | null;
}
const ctx = self as unknown as WorkerScope;
const post = (m: CrackMessage) => ctx.postMessage(m);

ctx.onmessage = (event: MessageEvent<CrackRequest>) => {
  const { worker, workers } = event.data;
  const s = new Uint8Array(256);
  let tested = 0;
  let bytes = 0; // decrypted bytes checked before each rejection
  let lastPost = performance.now();

  for (let key = worker; key < KEY_SPACE; key += workers) {
    const r = tryKey(key, DEMO_CIPHERTEXT, s);
    tested++;
    if (r < 0) {
      bytes += DEMO_CIPHERTEXT.length;
      post({ type: 'found', worker, key, tested, bytes });
      return;
    }
    bytes += r + 1;
    if ((tested & 0x3fff) === 0) {
      const now = performance.now();
      if (now - lastPost > 60) {
        post({ type: 'progress', worker, tested, bytes });
        lastPost = now;
      }
    }
  }
  post({ type: 'exhausted', worker, tested, bytes });
};
