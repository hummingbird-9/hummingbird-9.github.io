// Build script for the game catalog workers.
//
// Usage:
//   node scripts/build-games-workers.mjs
//
// Reads data/games-catalog.json, compresses it into the tab-separated catalog
// format used by games.html, splits the compressed data between the cdn-games
// and proxy-games workers, fills the templates, and writes:
//   workers/cdn-games/worker.js
//   workers/proxy-games/worker.js
//
// Games with a proxyRoot load their wrapper page through proxy-games. The
// proxy-games worker rewrites only jsDelivr/githack links owned by genizy or
// gn-math to its /gh/ route, which serves the files from raw.githubusercontent.com.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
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

function encodeLine(game, folder, cdnPart) {
  const extra = {};
  if (game.title && game.title !== titleFor(folder)) extra.t = game.title;
  if (Array.isArray(game.htmlFiles) && JSON.stringify(game.htmlFiles) !== JSON.stringify(['index.html'])) extra.h = game.htmlFiles;
  if (game.coverPath !== undefined && game.coverPath !== 'cover.png') extra.c = game.coverPath;
  if (game.coverPath && game.coverPart && Number(game.coverPart) !== cdnPart) extra.cp = Number(game.coverPart);
  if (game.coverUrl) extra.u = game.coverUrl;
  const defaultSearch = (folder + ' ' + (game.title || titleFor(folder))).toLowerCase();
  if (game.searchText && game.searchText !== defaultSearch) extra.s = game.searchText;
  if (game.proxyRoot) extra.p = game.proxyRoot;
  const extraJson = Object.keys(extra).length ? JSON.stringify(extra) : '';
  if (extraJson) return [folder, cdnPart, extraJson].join('\t');
  return [folder, cdnPart].join('\t');
}

const seen = new Set();
const lines = catalog.games.map(game => {
  const folder = String(game.folder || '').trim();
  if (!folder) throw new Error('Catalog entry without a folder');
  if (seen.has(folder)) throw new Error('Duplicate catalog folder: ' + folder);
  seen.add(folder);
  return encodeLine(game, folder, Number(game.cdnPart) || 0);
});
const tsv = lines.join('\n');
const gz = zlib.gzipSync(Buffer.from(tsv, 'utf8'), { level: 9 });
const b64 = gz.toString('base64');
const split = Math.floor((b64.length / 2) / 4) * 4;
const partA = b64.slice(0, split);
const partB = b64.slice(split);
if (Buffer.compare(Buffer.from(partA + partB, 'base64'), gz) !== 0) throw new Error('Split base64 round trip failed');

function quoteChunks(value) {
  const chunks = [];
  for (let i = 0; i < value.length; i += 1000) chunks.push('  "' + value.slice(i, i + 1000) + '"');
  return chunks.join(' +\n');
}

const cdnTemplate = fs.readFileSync(path.join(root, 'workers', 'cdn-games', 'worker.template.js'), 'utf8');
const proxyTemplate = fs.readFileSync(path.join(root, 'workers', 'proxy-games', 'worker.template.js'), 'utf8');
if (!cdnTemplate.includes('__CATALOG_A__')) throw new Error('cdn-games template is missing __CATALOG_A__');
if (!proxyTemplate.includes('__CATALOG_B__')) throw new Error('proxy-games template is missing __CATALOG_B__');

const cdnSource = cdnTemplate.replace('__CATALOG_A__', () => quoteChunks(partA));
const proxySource = proxyTemplate.replace('__CATALOG_B__', () => quoteChunks(partB));

fs.writeFileSync(path.join(root, 'workers', 'cdn-games', 'worker.js'), cdnSource);
fs.writeFileSync(path.join(root, 'workers', 'proxy-games', 'worker.js'), proxySource);

const proxied = catalog.games.filter(game => game.proxyRoot && game.proxyRoot.includes('/play/')).length;
console.log('Catalog games: ' + catalog.games.length + ', proxied via /play: ' + proxied);
console.log('Compressed TSV: ' + gz.length + ' bytes, base64: ' + b64.length + ' chars, cdn-games part: ' + partA.length + ', proxy-games part: ' + partB.length);
console.log('workers/cdn-games/worker.js: ' + Buffer.byteLength(cdnSource) + ' bytes');
console.log('workers/proxy-games/worker.js: ' + Buffer.byteLength(proxySource) + ' bytes');
