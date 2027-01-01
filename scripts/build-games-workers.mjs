// Build script for the game catalog workers.
//
// Usage:
//   node scripts/build-games-workers.mjs
//
// It reads data/games-catalog.json (the readable catalog), compresses it into the
// tab-separated catalog format used by games.html, splits the compressed data
// between the cdn-games and proxy-games workers, fills the templates, and writes:
//   workers/cdn-games/worker.js
//   workers/proxy-games/worker.js
// If esbuild is available locally, it also writes minified *.min.js files for deploy.
//
// Optional environment variables:
//   CATALOG_B_CHARS=4000   override how many base64 characters proxy-games holds
//   SKIP_MINIFY=1          skip esbuild minification

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = path.join(root, 'data', 'games-catalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
if (!catalog || !Array.isArray(catalog.games)) throw new Error('data/games-catalog.json must contain a "games" array');

function titleFor(folder) {
  return folder
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b([a-z])/g, letter => letter.toUpperCase());
}

function encodeFolder(folder) {
  return encodeURIComponent(folder).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

function proxyPlayRootFor(game) {
  if (!game.cdnPart || !game.proxyRoot) return '';
  return 'https://proxy-games.humming6ird-9.workers.dev/play/pt' + Number(game.cdnPart) + '/' + encodeFolder(game.folder) + '/';
}

function encodeLine(game, folder, cdnPart) {
  const extra = {};
  if (game.title && game.title !== titleFor(folder)) extra.t = game.title;
  if (Array.isArray(game.htmlFiles) && JSON.stringify(game.htmlFiles) !== JSON.stringify(['index.html'])) extra.h = game.htmlFiles;
  if (game.coverPath !== undefined && game.coverPath !== 'cover.png') extra.c = game.coverPath;
  if (game.coverPath && game.coverPart && Number(game.coverPart) !== cdnPart) extra.cp = Number(game.coverPart);
  if (game.coverUrl) extra.u = game.coverUrl;
  const defaultSearch = (folder + ' ' + (game.title || titleFor(folder))).toLowerCase();
  if (game.searchText && game.searchText !== defaultSearch) extra.s = game.searchText;
  let flags = '';
  if (game.proxyRoot) {
    if (game.proxyRoot === proxyPlayRootFor(game)) flags = 'p';
    else extra.p = game.proxyRoot;
  }
  const extraJson = Object.keys(extra).length ? JSON.stringify(extra) : '';
  if (flags && extraJson) return [folder, cdnPart, flags, extraJson].join('\t');
  if (flags) return [folder, cdnPart, flags].join('\t');
  if (extraJson) return [folder, cdnPart, extraJson].join('\t');
  return [folder, cdnPart].join('\t');
}

const seen = new Set();
let proxiedCount = 0;
const lines = catalog.games.map(game => {
  const folder = String(game.folder || '').trim();
  if (!folder) throw new Error('Catalog entry without a folder');
  if (seen.has(folder)) throw new Error('Duplicate catalog folder: ' + folder);
  seen.add(folder);
  const cdnPart = Number(game.cdnPart) || 0;
  if (game.proxyRoot === proxyPlayRootFor(game)) proxiedCount++;
  return encodeLine(game, folder, cdnPart);
});
const tsv = lines.join('\n');
const gz = zlib.gzipSync(Buffer.from(tsv, 'utf8'), { level: 9 });
const b64 = gz.toString('base64');
if (Buffer.compare(Buffer.from(b64, 'base64'), gz) !== 0) throw new Error('Catalog base64 round trip failed');

function quoteChunks(value, indent) {
  const chunks = [];
  for (let i = 0; i < value.length; i += 1000) chunks.push(indent + '"' + value.slice(i, i + 1000) + '"');
  return chunks.join(' +\n');
}

function findEsbuild() {
  const candidates = [
    process.env.ESBUILD_BINARY,
    path.join(root, '.work', 'node_modules', '.bin', 'esbuild'),
    path.join(root, 'node_modules', '.bin', 'esbuild')
  ].filter(Boolean);
  return candidates.find(candidate => fs.existsSync(candidate)) || '';
}

const esbuild = process.env.SKIP_MINIFY === '1' ? '' : findEsbuild();
const tmpDir = path.join(root, '.work');
fs.mkdirSync(tmpDir, { recursive: true });

function minifiedSize(source) {
  if (!esbuild) return null;
  const tmpIn = path.join(tmpDir, 'size-check-input.js');
  const tmpOut = path.join(tmpDir, 'size-check-output.js');
  fs.writeFileSync(tmpIn, source);
  execFileSync(esbuild, [tmpIn, '--minify', '--format=esm', '--charset=utf8', '--target=es2022', '--outfile=' + tmpOut], { stdio: 'pipe' });
  const size = fs.statSync(tmpOut).size;
  fs.rmSync(tmpIn, { force: true });
  fs.rmSync(tmpOut, { force: true });
  return size;
}

const cdnTemplate = fs.readFileSync(path.join(root, 'workers', 'cdn-games', 'worker.template.js'), 'utf8');
const proxyTemplate = fs.readFileSync(path.join(root, 'workers', 'proxy-games', 'worker.template.js'), 'utf8');
for (const [name, template] of [['cdn-games', cdnTemplate], ['proxy-games', proxyTemplate]]) {
  if (!template.includes(name === 'cdn-games' ? '__CATALOG_A__' : '__CATALOG_B__')) throw new Error(name + ' template is missing its catalog placeholder');
}

let bLength;
if (process.env.CATALOG_B_CHARS) {
  bLength = Number(process.env.CATALOG_B_CHARS);
} else {
  const cdnBase = minifiedSize(cdnTemplate.replace('__CATALOG_A__', '""')) ?? cdnTemplate.length;
  const proxyBase = minifiedSize(proxyTemplate.replace('__CATALOG_B__', '""')) ?? proxyTemplate.length;
  const best = Math.round(((b64.length + cdnBase - proxyBase) / 2) / 4) * 4;
  bLength = Math.max(400, Math.min(b64.length - 400, best));
}
if (!Number.isFinite(bLength) || bLength <= 0 || bLength >= b64.length || bLength % 4 !== 0) {
  throw new Error('CATALOG_B_CHARS must be a positive multiple of 4 smaller than the catalog base64 length (' + b64.length + ')');
}
const partA = b64.slice(0, b64.length - bLength);
const partB = b64.slice(b64.length - bLength);
if (Buffer.compare(Buffer.from(partA + partB, 'base64'), gz) !== 0) throw new Error('Split base64 round trip failed');

const cdnSource = cdnTemplate.replace('__CATALOG_A__', () => quoteChunks(partA, '  '));
const proxySource = proxyTemplate.replace('__CATALOG_B__', () => quoteChunks(partB, '  '));

function writeWorker(name, source) {
  const dir = path.join(root, 'workers', name);
  fs.mkdirSync(dir, { recursive: true });
  const outFile = path.join(dir, 'worker.js');
  fs.writeFileSync(outFile, source);
  let minFile = '';
  let minSize = 0;
  if (esbuild) {
    minFile = path.join(dir, 'worker.min.js');
    execFileSync(esbuild, [outFile, '--minify', '--format=esm', '--line-limit=1100', '--charset=utf8', '--target=es2022', '--outfile=' + minFile], { stdio: 'pipe' });
    minSize = fs.statSync(minFile).size;
  }
  return { outFile, sourceSize: Buffer.byteLength(source), minFile, minSize };
}

const cdnOut = writeWorker('cdn-games', cdnSource);
const proxyOut = writeWorker('proxy-games', proxySource);

console.log('Catalog games: ' + catalog.games.length + ', proxied: ' + proxiedCount);
console.log('Compressed TSV: ' + gz.length + ' bytes, base64: ' + b64.length + ' chars, cdn-games part: ' + partA.length + ', proxy-games part: ' + partB.length);
console.log('workers/cdn-games/worker.js: ' + cdnOut.sourceSize + ' bytes' + (cdnOut.minSize ? ', worker.min.js: ' + cdnOut.minSize + ' bytes' : ''));
console.log('workers/proxy-games/worker.js: ' + proxyOut.sourceSize + ' bytes' + (proxyOut.minSize ? ', worker.min.js: ' + proxyOut.minSize + ' bytes' : ''));
