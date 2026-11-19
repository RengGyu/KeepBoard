import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import test from 'node:test';
import { newClientId, sha256Hex } from '../src/browserCrypto';

test('plain HTTP keeps random v4 object IDs and hashes the original board and photo bytes', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto')!;
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) } });
  try {
    const ids = new Set(Array.from({ length: 100 }, () => newClientId()));
    assert.equal(ids.size, 100);
    for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    const payload = new TextEncoder().encode('새 종이 25장 · 코드네임');
    assert.equal(await sha256Hex(payload.buffer), createHash('sha256').update(payload).digest('hex'));
  } finally {
    Object.defineProperty(globalThis, 'crypto', original);
  }
});
