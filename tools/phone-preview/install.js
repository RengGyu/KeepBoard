// Boots the real KeepBoard server inside the page and routes the app's /api and /uploads requests to it.
import { createApp } from '../../server/index.ts';
import { Store } from '../../server/store.ts';
import { memory } from './shims/fs.js';

const DATA = '/keepboard-data';
const app = await createApp({ store: new Store(DATA, '/public'), ui: false });
const nativeFetch = window.fetch.bind(window);
const here = new URL('.', document.baseURI);
const publicURL = path => new URL(path.replace(/^\//, ''), here).href;

// Uploaded photos live in memory; <img> tags get object URLs for them.
const uploadURLs = new Map();
const uploadURL = path => {
  const name = `${DATA}/uploads/${path.split('/').pop()}`;
  if (!memory.has(name)) return path;
  if (!uploadURLs.has(name)) { const ext = name.split('.').pop(); uploadURLs.set(name, URL.createObjectURL(new Blob([memory.get(name)], { type: ext === 'svg' ? 'image/svg+xml' : `image/${ext === 'jpg' ? 'jpeg' : ext}` }))); }
  return uploadURLs.get(name);
};
const mapURL = value => value.startsWith('/uploads/') ? uploadURL(value) : value.startsWith('/') && !value.startsWith('//') ? publicURL(value) : value;

window.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href);
  const local = typeof input === 'string' && input.startsWith('/') && !input.startsWith('//');
  if (!local) return nativeFetch(input, init);
  if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/uploads/')) return nativeFetch(publicURL(url.pathname), init);
  const headers = {}; new Headers(init.headers ?? {}).forEach((v, k) => { headers[k] = v; });
  const body = typeof init.body === 'string' && init.body ? JSON.parse(init.body) : undefined;
  const result = await app.handle({ method: (init.method ?? 'GET').toUpperCase(), path: url.pathname, query: Object.fromEntries(url.searchParams), headers, body });
  return new Response(result.body, { status: result.status, headers: result.headers });
};

// The app references public files from the site root; the preview page serves them beside itself.
const mapSrcset = value => value.split(',').map(part => { const [u, ...rest] = part.trim().split(/\s+/); return [mapURL(u), ...rest].join(' '); }).join(', ');
const setAttribute = Element.prototype.setAttribute;
Element.prototype.setAttribute = function (name, value) {
  const key = String(name).toLowerCase();
  if (typeof value === 'string' && (key === 'src' || key === 'poster' || (key === 'href' && this.tagName === 'LINK'))) value = mapURL(value);
  else if (key === 'srcset' && typeof value === 'string') value = mapSrcset(value);
  return setAttribute.call(this, name, value);
};
for (const [Ctor, prop, map] of [[HTMLImageElement, 'src', mapURL], [HTMLImageElement, 'srcset', mapSrcset], [HTMLVideoElement, 'poster', mapURL]]) {
  const desc = Object.getOwnPropertyDescriptor(Ctor.prototype, prop);
  Object.defineProperty(Ctor.prototype, prop, { ...desc, set(value) { desc.set.call(this, typeof value === 'string' ? map(value) : value); } });
}

// The preview frame may refuse URL changes; the app keeps working without them.
const replaceState = history.replaceState.bind(history);
history.replaceState = (...args) => { try { replaceState(...args); } catch { /* frame refused the URL change */ } };
