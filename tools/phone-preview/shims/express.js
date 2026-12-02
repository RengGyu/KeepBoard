// A small Express-compatible router so the real server handlers run in the browser.
import { readFile, existsSync } from './fs.js';
import { join, extname } from './path.js';
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.heic': 'image/heic', '.heif': 'image/heif' };
function compile(pattern) {
  if (pattern === '/{*path}') return () => ({});
  const names = []; const re = new RegExp('^' + pattern.replace(/:([A-Za-z]+)/g, (_, n) => { names.push(n); return '([^/]+)'; }) + '/?$');
  return path => { const m = re.exec(path); return m && Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])])); };
}
export default function express() {
  const stack = [];
  const add = (method, prefix, handlers) => {
    if (typeof prefix === 'function') { handlers = [prefix, ...handlers]; prefix = '/'; }
    for (const handler of handlers) stack.push({ method, prefix, match: method ? compile(prefix) : null, handler });
  };
  const app = { use: (p, ...h) => add(null, p, h) };
  for (const m of ['get', 'post', 'put', 'patch', 'delete']) app[m] = (p, ...h) => add(m.toUpperCase(), p, h);
  app.handle = ({ method, path, query, headers, body }) => new Promise(resolve => {
    const result = { status: 200, headers: {}, body: null };
    const req = { method, path, query, body, params: {}, ip: '127.0.0.1', get: name => headers[name.toLowerCase()] };
    const res = {
      status(code) { result.status = code; return res; },
      setHeader(name, value) { result.headers[name] = value; return res; },
      json(value) { result.headers['Content-Type'] = 'application/json'; result.body = JSON.stringify(value); resolve(result); return res; },
      send(bytes, type) { result.headers['Content-Type'] = type; result.body = bytes; resolve(result); return res; },
      sendFile() { result.status = 404; result.body = '{}'; resolve(result); return res; },
    };
    let index = 0;
    const next = error => {
      while (index < stack.length) {
        const layer = stack[index++];
        const isErrorHandler = layer.handler.length === 4;
        if (!!error !== isErrorHandler) continue;
        if (layer.method && layer.method !== method) continue;
        if (layer.method) { const params = layer.match(path); if (!params) continue; req.params = params; }
        else if (layer.prefix !== '/' && path !== layer.prefix && !path.startsWith(layer.prefix + '/')) continue;
        try { const out = error ? layer.handler(error, req, res, next) : layer.handler(req, res, next); if (out?.catch) out.catch(next); }
        catch (thrown) { next(thrown); }
        return;
      }
      result.status = error ? 500 : 404; result.body = JSON.stringify({ error: error?.message ?? 'Not found' }); resolve(result);
    };
    next();
  });
  return app;
}
express.json = () => (_req, _res, next) => next();
// Serves files the Store wrote (uploaded photos); public assets are fetched from the published files instead.
express.static = root => async (req, res, next) => {
  const name = join(root, req.path.replace(/^\/uploads/, ''));
  if (!existsSync(name)) return next();
  res.send(await readFile(name), MIME[extname(name).toLowerCase()] ?? 'application/octet-stream');
};
