// Packs the preview build into an artifact page plus the public files it fetches at runtime.
// Usage: node tools/phone-preview/pack.mjs <vite build dir> <output dir>
import fs from 'node:fs';
import path from 'node:path';
const [build, out] = process.argv.slice(2);
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const assets = path.join(build, 'assets');
const css = fs.readdirSync(assets).filter(f => f.endsWith('.css')).map(f => fs.readFileSync(path.join(assets, f), 'utf8')).join('\n');
const js = fs.readdirSync(assets).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(assets, f), 'utf8')).join('\n');
// Fonts must load through a <link>; an @import inside an inline <style> is easy to lose.
const fontImport = /@import\s*(?:url\()?['"]?(https:\/\/fonts\.googleapis\.com[^'")]+)['"]?\)?;?/.exec(css);
const page = [
  '<title>KeepBoard</title>',
  fontImport ? `<link rel="stylesheet" href="${fontImport[1]}">` : '',
  `<style>${css.replace(fontImport?.[0] ?? '\u0000', '')}\n/* Preview frame: keep the floating bar clear of a phone's top inset. */\n.app-bar{top:calc(env(safe-area-inset-top,0px) + 10px)}</style>`,
  '<div id="root"></div>',
  `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`,
].join('\n');
fs.writeFileSync(path.join(out, 'index.html'), page);
const copy = rel => { const from = path.join(repo, 'public', rel), to = path.join(out, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); return rel; };
const files = [];
const walk = dir => fs.readdirSync(path.join(repo, 'public', dir), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
for (const rel of walk('brand/cartoon-v2/web')) files.push(copy(rel));
files.push(copy('demo-board.svg'));
files.push(copy('game-art/assets.json'));
for (const rel of walk('game-art').filter(f => /^game-art\/(games|common)\//.test(f) && /\.(svg|json)$/.test(f))) files.push(copy(rel));
if (fs.existsSync(path.join(repo, 'public/game-art/representative.svg'))) files.push(copy('game-art/representative.svg'));
// Art marked "existing" is addressed as /public/carcassonne-art/... by the resolver.
for (const rel of walk('carcassonne-art')) { const to = path.join(out, 'public', rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(repo, 'public', rel), to); files.push(path.join('public', rel)); }
fs.writeFileSync(path.join(out, 'files.json'), JSON.stringify(files));
console.log(`page ${Math.round(page.length / 1024)}KB, ${files.length} files`);
