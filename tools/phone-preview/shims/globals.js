// Node globals the server modules read at import time.
const b64 = { enc: bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); }, dec: text => Uint8Array.from(atob(text.replace(/\s/g, '')), c => c.charCodeAt(0)) };
class Buffer extends Uint8Array {
  static from(value, encoding) {
    if (typeof value === 'string') {
      if (encoding === 'base64') return Buffer.wrap(b64.dec(value));
      if (encoding === 'hex') return Buffer.wrap(Uint8Array.from(value.match(/../g) ?? [], h => parseInt(h, 16)));
      return Buffer.wrap(new TextEncoder().encode(value));
    }
    return Buffer.wrap(Uint8Array.from(value));
  }
  static wrap(bytes) { const b = new Buffer(bytes.length); b.set(bytes); return b; }
  static isBuffer(value) { return value instanceof Buffer; }
  toString(encoding) {
    if (encoding === 'base64') return b64.enc(this);
    if (encoding === 'hex') return [...this].map(v => v.toString(16).padStart(2, '0')).join('');
    return new TextDecoder().decode(this);
  }
}
globalThis.Buffer = Buffer;
globalThis.process = { env: {}, argv: [], loadEnvFile() {} };
