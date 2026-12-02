// In-memory file system for the server's Store, persisted per viewer in localStorage when it fits.
const PREFIX = 'keepboard-preview:';
const files = new Map();
try { for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key?.startsWith(PREFIX)) { const { kind, data } = JSON.parse(localStorage.getItem(key)); files.set(key.slice(PREFIX.length), kind === 'bin' ? Buffer.from(data, 'base64') : data); } } } catch { /* storage unavailable: start empty */ }
const persist = (name, value) => { try { if (value === undefined) localStorage.removeItem(PREFIX + name); else localStorage.setItem(PREFIX + name, JSON.stringify(typeof value === 'string' ? { kind: 'text', data: value } : { kind: 'bin', data: Buffer.wrap(value).toString('base64') })); } catch { /* quota or blocked storage: keep it in memory only */ } };
const enoent = name => Object.assign(new Error(`ENOENT: ${name}`), { code: 'ENOENT' });
export const memory = files;
export async function readFile(name, encoding) {
  if (!files.has(name)) throw enoent(name);
  const value = files.get(name);
  if (typeof value === 'string') return encoding ? value : Buffer.from(value);
  return encoding ? Buffer.wrap(value).toString(encoding === 'utf8' ? undefined : encoding) : Buffer.wrap(value);
}
export async function writeFile(name, value) { const stored = typeof value === 'string' ? value : Buffer.wrap(value); files.set(name, stored); persist(name, stored); }
export async function rename(from, to) { if (!files.has(from)) throw enoent(from); const value = files.get(from); files.delete(from); persist(from, undefined); files.set(to, value); persist(to, value); }
export async function mkdir() {}
export async function readdir(dir) { const prefix = dir.endsWith('/') ? dir : dir + '/'; const names = [...files.keys()].filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length)).filter(k => !k.includes('/')); if (!names.length) throw enoent(dir); return names; }
export const existsSync = name => files.has(name);
export default { readFile, writeFile, rename, mkdir, readdir, existsSync };
