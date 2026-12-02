// randomUUID, random bytes and a PIN hash. PBKDF2 stands in for scrypt in this browser-only preview.
export const randomUUID = () => crypto.randomUUID();
export const randomBytes = n => Buffer.wrap(crypto.getRandomValues(new Uint8Array(n)));
export function scrypt(secret, salt, length, callback) {
  (async () => {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(secret)), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(String(salt)), iterations: 120000, hash: 'SHA-256' }, key, length * 8);
    return Buffer.wrap(new Uint8Array(bits));
  })().then(result => callback(null, result), error => callback(error));
}
export const timingSafeEqual = (a, b) => { if (a.length !== b.length) throw new Error('length mismatch'); let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]; return diff === 0; };
export default { randomUUID, randomBytes, scrypt, timingSafeEqual };
