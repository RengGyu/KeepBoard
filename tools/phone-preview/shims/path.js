// Minimal POSIX path for the server code.
const normalize = p => { const out = []; for (const part of p.split('/')) { if (!part || part === '.') continue; if (part === '..') out.pop(); else out.push(part); } return '/' + out.join('/'); };
export const join = (...parts) => normalize(parts.join('/'));
export const resolve = (...parts) => { let p = ''; for (const part of parts) p = part.startsWith('/') ? part : `${p}/${part}`; return normalize(p.startsWith('/') ? p : `/${p}`); };
export const dirname = p => normalize(p).replace(/\/[^/]*$/, '') || '/';
export const basename = p => p.split('/').filter(Boolean).pop() ?? '';
export const extname = p => { const b = basename(p); const i = b.lastIndexOf('.'); return i > 0 ? b.slice(i) : ''; };
export default { join, resolve, dirname, basename, extname };
