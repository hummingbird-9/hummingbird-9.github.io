(() => {
  'use strict';

  const DB_NAME = 'hummingbird-offline-games';
  const DB_VERSION = 1;
  const GAME_STORE = 'games';
  const FILE_STORE = 'files';
  const OFFLINE_PREFIX = '/offline-games/';
  const SW_URL = '/offline-sw.js';

  const MIME_TYPES = Object.freeze({
    html: 'text/html; charset=utf-8',
    htm: 'text/html; charset=utf-8',
    js: 'text/javascript; charset=utf-8',
    mjs: 'text/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    json: 'application/json; charset=utf-8',
    map: 'application/json; charset=utf-8',
    webmanifest: 'application/manifest+json; charset=utf-8',
    wasm: 'application/wasm',
    txt: 'text/plain; charset=utf-8',
    md: 'text/plain; charset=utf-8',
    csv: 'text/csv; charset=utf-8',
    xml: 'application/xml; charset=utf-8',
    yml: 'text/plain; charset=utf-8',
    yaml: 'text/plain; charset=utf-8',
    ini: 'text/plain; charset=utf-8',
    cfg: 'text/plain; charset=utf-8',
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    avif: 'image/avif',
    bmp: 'image/bmp',
    ico: 'image/x-icon',
    mp3: 'audio/mpeg',
    ogg: 'audio/ogg',
    oga: 'audio/ogg',
    opus: 'audio/ogg',
    wav: 'audio/wav',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    flac: 'audio/flac',
    mp4: 'video/mp4',
    m4v: 'video/mp4',
    webm: 'video/webm',
    ogv: 'video/ogg',
    mov: 'video/quicktime',
    mpg: 'video/mpeg',
    woff: 'font/woff',
    woff2: 'font/woff2',
    ttf: 'font/ttf',
    otf: 'font/otf',
    eot: 'application/vnd.ms-fontobject',
    glb: 'model/gltf-binary',
    gltf: 'model/gltf+json',
    obj: 'text/plain; charset=utf-8',
    mtl: 'text/plain; charset=utf-8',
    swf: 'application/x-shockwave-flash',
    unityweb: 'application/octet-stream',
    data: 'application/octet-stream',
    pck: 'application/octet-stream',
    wast: 'text/plain; charset=utf-8',
    glsl: 'text/plain; charset=utf-8',
    vert: 'text/plain; charset=utf-8',
    frag: 'text/plain; charset=utf-8',
    wgsl: 'text/plain; charset=utf-8'
  });

  const TEXT_EXTENSIONS = new Set([
    'html', 'htm', 'js', 'mjs', 'css', 'json', 'map', 'webmanifest',
    'txt', 'md', 'csv', 'xml', 'yml', 'yaml', 'ini', 'cfg', 'svg',
    'glsl', 'vert', 'frag', 'wgsl', 'wast'
  ]);

  const SYNC_TEXT_EXTENSIONS = new Set([
    'txt', 'csv', 'tsv', 'json', 'xml', 'ini', 'cfg', 'yml', 'yaml', 'md',
    'svg', 'atlas', 'fnt', 'plist', 'glsl', 'vert', 'frag', 'wgsl', 'wast',
    'obj', 'mtl', 'map', 'webmanifest'
  ]);
  const SYNC_FILE_LIMIT = 2 * 1024 * 1024;
  const SYNC_TOTAL_LIMIT = 4 * 1024 * 1024;

  function extensionOf(path) {
    const clean = String(path || '').split(/[?#]/)[0];
    const name = clean.slice(clean.lastIndexOf('/') + 1);
    const dot = name.lastIndexOf('.');
    return dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
  }

  function guessMime(path) {
    const lower = String(path || '').toLowerCase();
    if (/\.pck\.part\d+$/.test(lower) || /\.part\d+$/.test(lower) || /\.cfpages-part-\d+$/.test(lower)) {
      return 'application/octet-stream';
    }
    return MIME_TYPES[extensionOf(lower)] || 'application/octet-stream';
  }

  function isTextPath(path) {
    return TEXT_EXTENSIONS.has(extensionOf(path));
  }

  function normalizePath(value) {
    const parts = String(value == null ? '' : value).replace(/\\/g, '/').split('/');
    const output = [];
    for (const part of parts) {
      if (!part || part === '.') continue;
      if (part === '..') output.pop();
      else output.push(part);
    }
    return output.join('/');
  }

  function encodePath(path) {
    return String(path || '').split('/').filter(Boolean).map(encodeURIComponent).join('/');
  }

  function bytesToBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let index = 0; index < bytes.length; index += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
    }
    return btoa(binary);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function safeFilename(value) {
    const cleaned = String(value || 'game').replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '');
    return cleaned || 'game';
  }

  function gameBaseUrl(game, suppliedBaseUrl) {
    if (typeof suppliedBaseUrl === 'string' && suppliedBaseUrl) return suppliedBaseUrl;
    if (game && typeof game.proxyRoot === 'string' && game.proxyRoot) return game.proxyRoot;
    const root = game && typeof game.resolvedCdnRoot === 'string' ? game.resolvedCdnRoot : '';
    return root && game && game.folder ? root + encodePath(game.folder) + '/' : '';
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // IndexedDB storage for offline game copies.

  function openDatabase() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('This browser does not support IndexedDB.'));
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(GAME_STORE)) {
          database.createObjectStore(GAME_STORE, { keyPath: 'folder' });
        }
        if (!database.objectStoreNames.contains(FILE_STORE)) {
          const store = database.createObjectStore(FILE_STORE, { keyPath: ['folder', 'path'] });
          if (!store.indexNames.contains('folder')) store.createIndex('folder', 'folder', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open offline storage.'));
      request.onblocked = () => reject(new Error('Offline storage is blocked by another open tab. Close other site tabs and try again.'));
    });
  }

  function putFileRecord(database, record) {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FILE_STORE, 'readwrite');
      transaction.objectStore(FILE_STORE).put(record);
      transaction.oncomplete = () => resolve();
      const fail = () => reject(transaction.error || new Error('Could not write a game file to IndexedDB.'));
      transaction.onerror = fail;
      transaction.onabort = fail;
    });
  }

  function deleteStaleFiles(database, folder, keepPaths) {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FILE_STORE, 'readwrite');
      const store = transaction.objectStore(FILE_STORE);
      const index = store.index('folder');
      const request = index.openCursor(IDBKeyRange.only(folder));
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        if (!keepPaths.has(cursor.value && cursor.value.path)) cursor.delete();
        cursor.continue();
      };
      transaction.oncomplete = () => resolve();
      const fail = () => reject(transaction.error || new Error('Could not clean old offline files.'));
      transaction.onerror = fail;
      transaction.onabort = fail;
    });
  }

  function putGameRecord(database, record) {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(GAME_STORE, 'readwrite');
      transaction.objectStore(GAME_STORE).put(record);
      transaction.oncomplete = () => resolve();
      const fail = () => reject(transaction.error || new Error('Could not save offline game details.'));
      transaction.onerror = fail;
      transaction.onabort = fail;
    });
  }

  function removeGameWithDatabase(database, folder) {
    return new Promise((resolve, reject) => {
      const transaction = database.transaction([GAME_STORE, FILE_STORE], 'readwrite');
      transaction.objectStore(GAME_STORE).delete(folder);
      const index = transaction.objectStore(FILE_STORE).index('folder');
      const request = index.openCursor(IDBKeyRange.only(folder));
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        cursor.delete();
        cursor.continue();
      };
      transaction.oncomplete = () => resolve();
      const fail = () => reject(transaction.error || new Error('Could not remove the offline game.'));
      transaction.onerror = fail;
      transaction.onabort = fail;
    });
  }

  async function loadSavedFolders() {
    if (!('indexedDB' in window)) return [];
    const database = await openDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(GAME_STORE, 'readonly');
        const request = transaction.objectStore(GAME_STORE).getAllKeys();
        request.onsuccess = () => resolve((request.result || []).map(String));
        request.onerror = () => reject(request.error || new Error('Could not read offline games.'));
      });
    } finally {
      try { database.close(); } catch (_) {}
    }
  }

  async function saveGame({ game, files, fetchFile, onProgress }) {
    if (!game || !game.folder) throw new Error('No game was selected.');
    await ensureWorker();
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      try { await navigator.storage.persist(); } catch (_) {}
    }

    const paths = [];
    const seen = new Set();
    for (const item of files || []) {
      const path = normalizePath(item && item.path);
      if (!path || seen.has(path)) continue;
      seen.add(path);
      paths.push(path);
    }
    if (!paths.length) throw new Error('No files were found in this game folder.');

    const database = await openDatabase();
    const keepPaths = new Set(paths);
    const syncPaths = [];
    const failures = [];
    let next = 0;
    let completed = 0;
    let totalBytes = 0;
    let syncBytes = 0;

    async function worker() {
      while (next < paths.length) {
        const path = paths[next++];
        try {
          const buffer = await fetchFile(path);
          const data = buffer instanceof ArrayBuffer
            ? buffer
            : buffer && buffer.buffer
              ? buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
              : null;
          if (!data) throw new Error('Invalid file data.');
          await putFileRecord(database, {
            folder: game.folder,
            path,
            type: guessMime(path),
            size: data.byteLength,
            data
          });
          totalBytes += data.byteLength;
          if (SYNC_TEXT_EXTENSIONS.has(extensionOf(path)) && data.byteLength <= SYNC_FILE_LIMIT && syncBytes + data.byteLength <= SYNC_TOTAL_LIMIT) {
            syncPaths.push(path);
            syncBytes += data.byteLength;
          }
        } catch (error) {
          failures.push(path + ': ' + (error && error.message ? error.message : String(error)));
        }
        completed++;
        if (onProgress) onProgress(completed, paths.length, 'Saving');
      }
    }

    try {
      await Promise.all(Array.from({ length: Math.min(4, paths.length) }, () => worker()));
      if (failures.length) throw new Error(failures.length + ' file(s) could not be saved. First: ' + failures[0]);
      await deleteStaleFiles(database, game.folder, keepPaths);
      await putGameRecord(database, {
        folder: game.folder,
        title: game.title || game.folder,
        savedAt: Date.now(),
        fileCount: paths.length,
        totalBytes,
        entryFiles: Array.isArray(game.htmlFiles) && game.htmlFiles.length ? game.htmlFiles.slice() : ['index.html'],
        syncPaths
      });
      return { folder: game.folder, fileCount: paths.length, totalBytes };
    } catch (error) {
      try { await removeGameWithDatabase(database, game.folder); } catch (_) {}
      if (error && error.name === 'QuotaExceededError') {
        throw new Error('Not enough browser storage space to save this game.');
      }
      throw error;
    } finally {
      try { database.close(); } catch (_) {}
    }
  }

  async function removeGame(folder) {
    if (!folder) return;
    const database = await openDatabase();
    try { await removeGameWithDatabase(database, folder); }
    finally { try { database.close(); } catch (_) {} }
  }

  // Service worker registration and offline URLs.

  let workerPromise = null;

  function ensureWorker() {
    if (!('serviceWorker' in navigator)) {
      return Promise.reject(new Error('This browser does not support service workers.'));
    }
    if (!workerPromise) {
      workerPromise = navigator.serviceWorker
        .register(SW_URL, { scope: '/', updateViaCache: 'none' })
        .then(registration => navigator.serviceWorker.ready.then(() => registration))
        .catch(error => {
          workerPromise = null;
          throw error;
        });
    }
    return workerPromise;
  }

  function waitForController(timeout = 2500) {
    if (!('serviceWorker' in navigator)) return Promise.resolve(false);
    if (navigator.serviceWorker.controller) return Promise.resolve(true);
    return new Promise(resolve => {
      let settled = false;
      let timer = 0;
      const finish = value => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        navigator.serviceWorker.removeEventListener('controllerchange', onChange);
        resolve(value);
      };
      const onChange = () => finish(true);
      timer = setTimeout(() => finish(!!navigator.serviceWorker.controller), timeout);
      navigator.serviceWorker.addEventListener('controllerchange', onChange);
    });
  }

  function offlineUrl(folder, file) {
    const relative = normalizePath(file || 'index.html') || 'index.html';
    return OFFLINE_PREFIX + encodeURIComponent(String(folder || '')) + '/' + encodePath(relative);
  }

  // Single-file HTML builder. The generated file stores every game file in one
  // script block, then turns them into blob URLs and starts the entry page.

  async function buildSingleFile({ game, files, fetchFile, entryFile, baseUrl, onProgress }) {
    const paths = [];
    const seen = new Set();
    for (const item of files || []) {
      const path = normalizePath(item && item.path);
      if (!path || seen.has(path)) continue;
      seen.add(path);
      paths.push(path);
    }
    if (!paths.length) throw new Error('No files were found in this game folder.');

    let entry = normalizePath(entryFile || 'index.html');
    if (!seen.has(entry)) entry = seen.has('index.html') ? 'index.html' : (paths.find(path => /\.html?$/i.test(path)) || '');
    if (!entry) throw new Error('This game does not have an HTML page to pack.');

    const rawFiles = new Map();
    let next = 0;
    let completed = 0;
    async function worker() {
      while (next < paths.length) {
        const path = paths[next++];
        try {
          const buffer = await fetchFile(path);
          const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
          rawFiles.set(path, bytes);
        } catch (error) {
          throw new Error('Could not fetch ' + path + ': ' + (error && error.message ? error.message : String(error)));
        }
        completed++;
        if (onProgress) onProgress(completed, paths.length, 'Packing');
      }
    }
    await Promise.all(Array.from({ length: Math.min(5, paths.length) }, () => worker()));

    const filePayload = {};
    for (const path of paths) {
      const bytes = rawFiles.get(path);
      const mime = guessMime(path);
      let text = null;
      if (isTextPath(path)) {
        try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
        catch (_) { text = null; }
      }
      filePayload[path] = text !== null
        ? { m: mime, s: text }
        : { m: mime, b: bytesToBase64(bytes) };
      rawFiles.delete(path);
    }
    if (!filePayload[entry] || typeof filePayload[entry].s !== 'string') {
      throw new Error('The game HTML entry page is not valid text.');
    }

    if (onProgress) onProgress(paths.length, paths.length, 'Building HTML');
    const payload = {
      v: 1,
      title: game.title || game.folder || 'Game',
      folder: game.folder || '',
      entry,
      base: gameBaseUrl(game, baseUrl),
      f: filePayload
    };
    const payloadJson = JSON.stringify(payload)
      .replace(/</g, '\\u003c')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
    const title = escapeHtml(payload.title);
    const bootSource = '(' + bootSingleFile.toString() + ')();';
    const html = '<!DOCTYPE html>\n<html lang="en">\n<head>\n' +
      '<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
      '<title>' + title + '</title>\n' +
      '<style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#000}</style>\n' +
      '</head>\n<body>\n' +
      '<script id="game-archive" type="application/json">' + payloadJson + '</script>\n' +
      '<script>\n' +
      'try {\n' + bootSource + '\n} catch (error) {\n' +
      'console.error("Could not start the offline game:", error);\n' +
      'document.body.innerHTML = "";\n' +
      'var message = document.createElement("pre");\n' +
      'message.style.cssText = "color:#fff;font:16px/1.5 sans-serif;white-space:pre-wrap;padding:24px";\n' +
      'message.textContent = "Could not start this packed game: " + (error && error.message ? error.message : String(error));\n' +
      'document.body.appendChild(message);\n' +
      '}\n' +
      '</script>\n' +
      '</body>\n</html>';
    return new Blob([html], { type: 'text/html;charset=utf-8' });
  }

  function bootSingleFile() {
    const archiveNode = document.getElementById('game-archive');
    const payload = JSON.parse(archiveNode.textContent);
    const fileData = payload.f || {};
    const keys = Object.keys(fileData);
    const keySet = new Set(keys);
    const blobUrls = Object.create(null);
    const encoder = new TextEncoder();

    function dirname(path) {
      const clean = String(path || '');
      const index = clean.lastIndexOf('/');
      return index >= 0 ? clean.slice(0, index) : '';
    }

    function normalizePath(value) {
      const parts = String(value == null ? '' : value).replace(/\\/g, '/').split('/');
      const output = [];
      for (const part of parts) {
        if (!part || part === '.') continue;
        if (part === '..') output.pop();
        else output.push(part);
      }
      return output.join('/');
    }

    function decodeSafe(value) {
      try { return decodeURIComponent(value); }
      catch (_) { return value; }
    }

    function lookupKey(key) {
      const clean = normalizePath(key);
      if (!clean) return '';
      if (keySet.has(clean)) return clean;
      if (keySet.has(clean + '/index.html')) return clean + '/index.html';
      return '';
    }

    function matchSuffix(path) {
      const clean = normalizePath(path);
      if (!clean) return '';
      let tail = '';
      for (const key of keys) {
        if (clean === key) return key;
        if (clean.endsWith('/' + key) && key.length > tail.length) tail = key;
        else if (!tail && key.endsWith('/' + clean)) tail = key;
      }
      return tail;
    }

    function resolveAssetKey(raw, baseDir) {
      if (typeof raw !== 'string') return '';
      let value = raw.trim();
      if (!value) return '';
      if (/^(?:data:|blob:|javascript:|mailto:|tel:|about:|#|\/\/)/i.test(value)) return '';
      const hashIndex = value.indexOf('#');
      if (hashIndex >= 0) value = value.slice(0, hashIndex);
      const queryIndex = value.indexOf('?');
      if (queryIndex >= 0) value = value.slice(0, queryIndex);
      if (!value) return '';
      if (value.startsWith('gameasset:')) return lookupKey(decodeSafe(value.slice(10))) || matchSuffix(decodeSafe(value.slice(10)));
      if (/^https?:/i.test(value)) {
        try {
          const url = new URL(value);
          const path = normalizePath(decodeSafe(url.pathname));
          const mirrored = lookupKey('_ext/' + url.host + path);
          if (mirrored) return mirrored;
          const base = new URL(payload.base || 'https://local.invalid/');
          const basePath = normalizePath(decodeSafe(base.pathname));
          if (basePath && (path === basePath || path.startsWith(basePath + '/'))) {
            const relative = normalizePath(path.slice(basePath.length));
            const found = lookupKey(relative);
            if (found) return found;
          }
          if (payload.folder) {
            const marker = '/' + payload.folder + '/';
            const decoded = decodeSafe(url.pathname);
            const index = decoded.indexOf(marker);
            if (index >= 0) {
              const found = lookupKey(normalizePath(decoded.slice(index + marker.length)));
              if (found) return found;
            }
          }
          return matchSuffix(path);
        } catch (_) {
          return '';
        }
      }
      if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return '';
      const isRoot = value.startsWith('/');
      const relative = normalizePath(isRoot ? value : (baseDir ? baseDir + '/' + value : value));
      let found = lookupKey(relative);
      if (!found && !isRoot) found = lookupKey(normalizePath(value));
      if (!found) found = matchSuffix(relative);
      return found;
    }

    function safeJson(value) {
      return JSON.stringify(value)
        .replace(/</g, '\\u003c')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
    }

    function rewriteJsLiterals(source, baseDir) {
      if (!source || (source.indexOf('.') < 0 && source.indexOf('/') < 0)) return source;
      return source.replace(/(["'`])((?:\\.|(?!\1)[^\\\r\n])*?)\1/g, (match, quote, body) => {
        if (quote === '`' && body.indexOf('${') >= 0) return match;
        if (!body || body.length > 2048 || body.indexOf('\\') >= 0) return match;
        if (/^(?:data:|blob:|javascript:|about:|mailto:|tel:|\/\/)/i.test(body)) return match;
        const hashIndex = body.indexOf('#');
        const hash = hashIndex >= 0 ? body.slice(hashIndex) : '';
        const beforeHash = hashIndex >= 0 ? body.slice(0, hashIndex) : body;
        const rawPath = beforeHash.split('?')[0];
        if (!rawPath || rawPath.indexOf('/') < 0) return match;
        const key = resolveAssetKey(rawPath, baseDir);
        if (!key) return match;
        return quote + 'gameasset:' + key + hash + quote;
      });
    }

    function decodeBase64(value) {
      const binary = atob(value);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
      return bytes;
    }

    function rewriteCss(css, baseDir) {
      let output = String(css || '');
      output = output.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (match, quote, raw) => {
        const value = String(raw || '').trim();
        if (!value) return match;
        if (/^(?:data:|blob:|\/\/|#)/i.test(value)) return match;
        const hashIndex = value.indexOf('#');
        const hash = hashIndex >= 0 ? value.slice(hashIndex) : '';
        const rawPath = (hashIndex >= 0 ? value.slice(0, hashIndex) : value).split('?')[0];
        const key = resolveAssetKey(rawPath, baseDir);
        if (!key || !blobUrls[key]) return match;
        return 'url("' + blobUrls[key] + hash + '")';
      });
      output = output.replace(/@import\s+(['"])([^'"]+)\1/gi, (match, quote, raw) => {
        const key = resolveAssetKey(String(raw).split('#')[0].split('?')[0], baseDir);
        if (!key || !blobUrls[key]) return match;
        return '@import "' + blobUrls[key] + '"';
      });
      return output;
    }

    function rewriteSvg(svg, baseDir) {
      let output = rewriteCss(svg, baseDir);
      output = output.replace(/\b(href|xlink:href|src)\s*=\s*(["'])(.*?)\2/gi, (match, name, quote, raw) => {
        const value = String(raw || '').trim();
        if (!value || /^(?:data:|blob:|\/\/|#|mailto:|javascript:)/i.test(value)) return match;
        const hashIndex = value.indexOf('#');
        const hash = hashIndex >= 0 ? value.slice(hashIndex) : '';
        const rawPath = (hashIndex >= 0 ? value.slice(0, hashIndex) : value).split('?')[0];
        const key = resolveAssetKey(rawPath, baseDir);
        if (!key || !blobUrls[key]) return match;
        return name + '=' + quote + blobUrls[key] + hash + quote;
      });
      return output;
    }

    function rewriteSrcset(value, baseDir, htmlBase) {
      return String(value || '').split(',').map(part => {
        const trimmed = part.trim();
        if (!trimmed) return part;
        const pieces = trimmed.split(/\s+/);
        const raw = pieces.shift();
        if (!raw) return part;
        const rewritten = rewriteHtmlUrl(raw, baseDir, htmlBase);
        if (!rewritten) return part;
        return [rewritten, ...pieces].join(' ');
      }).join(', ');
    }

    function rewriteHtmlUrl(value, baseDir, htmlBase) {
      if (typeof value !== 'string') return '';
      let trimmed = value.trim();
      if (!trimmed) return '';
      if (/^(?:data:|blob:|#|javascript:|mailto:|tel:|about:|\/\/)/i.test(trimmed)) return '';
      let hash = '';
      const hashIndex = trimmed.indexOf('#');
      if (hashIndex >= 0) {
        hash = trimmed.slice(hashIndex);
        trimmed = trimmed.slice(0, hashIndex);
      }
      if (!trimmed) return '';
      if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed) || /^https?:/i.test(trimmed)) {
        try {
          trimmed = new URL(trimmed, htmlBase || payload.base || 'https://local.invalid/').href;
        } catch (_) {}
      }
      const rawPath = trimmed.split('?')[0].split('#')[0];
      const key = resolveAssetKey(rawPath, baseDir);
      if (!key || !blobUrls[key]) return '';
      return blobUrls[key] + hash;
    }

    function rewriteHtmlDocument(htmlText, filePath, includeShim) {
      const doc = new DOMParser().parseFromString(String(htmlText || ''), 'text/html');
      const baseDir = dirname(filePath);
      let htmlBase = payload.base || 'https://local.invalid/';
      const baseNode = doc.querySelector('base[href]');
      if (baseNode) {
        try { htmlBase = new URL(baseNode.getAttribute('href') || '', htmlBase).href; } catch (_) {}
      }
      doc.querySelectorAll('base').forEach(node => node.remove());
      doc.querySelectorAll('meta[http-equiv]').forEach(node => {
        if ((node.getAttribute('http-equiv') || '').toLowerCase() === 'content-security-policy') node.remove();
      });

      const existingImportMaps = [];
      if (includeShim) {
        doc.querySelectorAll('script[type="importmap"]').forEach(node => {
          existingImportMaps.push(node.textContent || '');
          node.remove();
        });
      }

      doc.querySelectorAll('*').forEach(element => {
        for (const attribute of ['src', 'href', 'poster', 'data', 'background', 'action']) {
          if (!element.hasAttribute(attribute)) continue;
          const rewritten = rewriteHtmlUrl(element.getAttribute(attribute), baseDir, htmlBase);
          if (rewritten) element.setAttribute(attribute, rewritten);
        }
        if (element.hasAttribute('srcset')) {
          const rewritten = rewriteSrcset(element.getAttribute('srcset'), baseDir, htmlBase);
          if (rewritten) element.setAttribute('srcset', rewritten);
        }
        if (element.hasAttribute('style')) {
          element.setAttribute('style', rewriteCss(element.getAttribute('style'), baseDir));
        }
        if (element.hasAttribute('integrity')) element.removeAttribute('integrity');

        const tag = element.tagName ? element.tagName.toLowerCase() : '';
        if (tag === 'style') {
          element.textContent = rewriteCss(element.textContent || '', baseDir);
        } else if (tag === 'script') {
          let inlined = false;
          if (includeShim && element.hasAttribute('src')) {
            const source = element.getAttribute('src');
            const key = keys.find(candidate => blobUrls[candidate] === source && /\.m?js$/i.test(candidate));
            const item = key ? fileData[key] : null;
            if (item && typeof item.s === 'string') {
              const code = rewriteJsLiterals(item.s, dirname(key));
              element.removeAttribute('src');
              element.removeAttribute('integrity');
              element.removeAttribute('crossorigin');
              element.textContent = code.replace(/<\/script/gi, '<\\/script');
              inlined = true;
            }
          }
          if (!inlined && !element.hasAttribute('src')) {
            const type = (element.getAttribute('type') || '').toLowerCase();
            if (!type || type === 'module' || type.indexOf('javascript') >= 0 || type === 'text/ecmascript') {
              element.textContent = rewriteJsLiterals(element.textContent || '', baseDir).replace(/<\/script/gi, '<\\/script');
            }
          }
        }
      });

      if (includeShim) {
        const head = doc.head || doc.documentElement;
        const assetMap = {};
        for (const path of keys) {
          if (!blobUrls[path]) continue;
          const item = fileData[path] || {};
          assetMap[path] = { u: blobUrls[path], m: item.m || 'application/octet-stream' };
        }
        const config = {
          assets: assetMap,
          baseDir: dirname(payload.entry || ''),
          baseUrl: payload.base || '',
          folder: payload.folder || ''
        };
        const shimScript = doc.createElement('script');
        shimScript.textContent = '(' + runtimeShim.toString() + ')(' + safeJson(config) + ');';
        head.insertBefore(shimScript, head.firstChild);

        const importMap = { imports: {} };
        for (const raw of existingImportMaps) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.imports && typeof parsed.imports === 'object') {
              Object.assign(importMap.imports, parsed.imports);
            }
          } catch (_) {}
        }
        for (const path of keys) {
          if (blobUrls[path] && /\.m?js$/i.test(path)) {
            importMap.imports['gameasset:' + path] = blobUrls[path];
          }
        }
        const importScript = doc.createElement('script');
        importScript.type = 'importmap';
        importScript.textContent = safeJson(importMap);
        head.insertBefore(importScript, shimScript.nextSibling);
      }

      return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    }

    // Create binary and plain text blobs first.
    for (const path of keys) {
      const item = fileData[path];
      if (!item) continue;
      const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
      if (ext === 'css' || ext === 'svg' || ext === 'html' || ext === 'htm') continue;
      let bytes;
      if (typeof item.s === 'string') {
        let text = item.s;
        if (ext === 'js' || ext === 'mjs' || /javascript/i.test(item.m || '')) {
          text = rewriteJsLiterals(text, dirname(path));
        }
        bytes = encoder.encode(text);
      } else {
        bytes = decodeBase64(item.b || '');
      }
      blobUrls[path] = URL.createObjectURL(new Blob([bytes], { type: item.m || 'application/octet-stream' }));
    }

    // Stylesheets and SVG depend on the other blob URLs.
    for (const path of keys) {
      const item = fileData[path];
      if (!item || typeof item.s !== 'string') continue;
      const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
      if (ext === 'css') {
        blobUrls[path] = URL.createObjectURL(new Blob([rewriteCss(item.s, dirname(path))], { type: item.m || 'text/css' }));
      } else if (ext === 'svg') {
        blobUrls[path] = URL.createObjectURL(new Blob([rewriteSvg(item.s, dirname(path))], { type: item.m || 'image/svg+xml' }));
      }
    }

    // Secondary HTML pages get static asset URLs.
    for (const path of keys) {
      if (path === payload.entry) continue;
      const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
      const item = fileData[path];
      if ((ext === 'html' || ext === 'htm') && item && typeof item.s === 'string') {
        const rewritten = rewriteHtmlDocument(item.s, path, false);
        blobUrls[path] = URL.createObjectURL(new Blob([rewritten], { type: 'text/html;charset=utf-8' }));
      }
    }

    const entryItem = fileData[payload.entry];
    if (!entryItem || typeof entryItem.s !== 'string') {
      throw new Error('The packed game has no HTML entry page.');
    }
    const entryHtml = rewriteHtmlDocument(entryItem.s, payload.entry, true);
    try { archiveNode.remove(); } catch (_) {}
    const startGame = () => {
      document.open();
      document.write(entryHtml);
      document.close();
    };
    if (document.readyState === 'complete') {
      startGame();
    } else {
      window.addEventListener('load', startGame, { once: true });
    }

    function runtimeShim(config) {
      const assets = config.assets || {};
      const keys = Object.keys(assets);
      const sortedKeys = keys.slice().sort((a, b) => b.length - a.length);
      const baseDir = config.baseDir || '';
      const baseUrl = config.baseUrl || '';
      const folder = config.folder || '';
      const suffixCache = new Map();

      function normalizePath(value) {
        const parts = String(value == null ? '' : value).replace(/\\/g, '/').split('/');
        const output = [];
        for (const part of parts) {
          if (!part || part === '.') continue;
          if (part === '..') output.pop();
          else output.push(part);
        }
        return output.join('/');
      }

      function decodeSafe(value) {
        try { return decodeURIComponent(value); }
        catch (_) { return value; }
      }

      function matchSuffix(path) {
        const clean = normalizePath(path);
        if (!clean) return '';
        if (suffixCache.has(clean)) return suffixCache.get(clean);
        let best = '';
        let foundExact = '';
        for (const key of keys) {
          if (clean === key) { foundExact = key; break; }
          if (clean.endsWith('/' + key)) {
            if (key.length > best.length) best = key;
          } else if (!best && key.endsWith('/' + clean) && !foundExact) {
            foundExact = key;
          }
        }
        const result = foundExact || best;
        suffixCache.set(clean, result);
        return result;
      }

      function matchKey(key) {
        const clean = normalizePath(key);
        if (!clean) return '';
        if (assets[clean]) return clean;
        if (assets[clean + '/index.html']) return clean + '/index.html';
        return matchSuffix(clean);
      }

      function resolve(raw) {
        if (raw == null) return '';
        let value = String(raw).trim();
        if (!value) return '';
        if (/^(?:data:|blob:|javascript:|mailto:|tel:|about:|#)/i.test(value)) return '';
        let hash = '';
        const hashIndex = value.indexOf('#');
        if (hashIndex >= 0) { hash = value.slice(hashIndex); value = value.slice(0, hashIndex); }
        const queryIndex = value.indexOf('?');
        if (queryIndex >= 0) value = value.slice(0, queryIndex);
        if (!value) return '';
        const tokenIndex = value.indexOf('gameasset:');
        if (tokenIndex > 0) value = value.slice(tokenIndex);

        if (value.startsWith('gameasset:')) {
          const found = matchKey(decodeSafe(value.slice(10)));
          return found ? assets[found].u + hash : '';
        }
        if (/^https?:/i.test(value)) {
          try {
            const url = new URL(value);
            const decodedPath = normalizePath(decodeSafe(url.pathname));
            const mirrored = matchKey('_ext/' + url.host + decodedPath);
            if (mirrored) return assets[mirrored].u + hash;
            if (baseUrl) {
              try {
                const basePath = normalizePath(decodeSafe(new URL(baseUrl).pathname));
                if (basePath && (decodedPath === basePath || decodedPath.startsWith(basePath + '/'))) {
                  const relative = normalizePath(decodedPath.slice(basePath.length));
                  const found = matchKey(relative);
                  if (found) return assets[found].u + hash;
                }
              } catch (_) {}
            }
            if (folder) {
              const marker = '/' + folder + '/';
              const index = decodedPath.indexOf(marker);
              if (index >= 0) {
                const found = matchKey(normalizePath(decodedPath.slice(index + marker.length)));
                if (found) return assets[found].u + hash;
              }
            }
            const suffix = matchSuffix(decodedPath);
            if (suffix) return assets[suffix].u + hash;
          } catch (_) {}
          return '';
        }
        if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
          if (/^file:/i.test(value)) {
            try {
              const path = normalizePath(decodeSafe(new URL(value).pathname));
              const found = matchSuffix(path) || matchKey(path);
              if (found) return assets[found].u + hash;
            } catch (_) {}
          }
          return '';
        }
        if (value.startsWith('//')) return '';

        const isRoot = value.startsWith('/');
        const relative = normalizePath(isRoot ? value : (baseDir ? baseDir + '/' + value : value));
        let found = matchKey(relative);
        if (!found && !isRoot) found = matchKey(normalizePath(value));
        if (!found && isRoot) found = matchSuffix(relative);
        return found ? assets[found].u + hash : '';
      }

      function replaceTokens(text) {
        if (typeof text !== 'string' || text.indexOf('gameasset:') < 0) return text;
        let output = text;
        for (const key of sortedKeys) {
          const token = 'gameasset:' + key;
          if (output.indexOf(token) >= 0) {
            output = output.split(token).join(assets[key].u);
          }
        }
        return output;
      }

      function mapAttribute(attribute, value) {
        if (typeof value !== 'string') return value;
        let output = value;
        if (/^(?:src|href|poster|data|background|action)$/i.test(attribute)) {
          return resolve(output) || output;
        }
        if (/^srcset$/i.test(attribute)) {
          return replaceTokens(output);
        }
        if (/^style$/i.test(attribute)) {
          output = replaceTokens(output);
          return output.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (match, quote, raw) => {
            const resolved = resolve(raw);
            return resolved ? 'url("' + resolved + '")' : match;
          });
        }
        return replaceTokens(output);
      }

      function mapHtmlString(text) {
        if (typeof text !== 'string') return text;
        let output = replaceTokens(text);
        if (output.indexOf('<') < 0) return output;
        output = output.replace(/\b(src|href|poster|data|background|action)\s*=\s*(["'])(.*?)\2/gi, (match, name, quote, raw) => {
          const resolved = resolve(raw);
          return resolved ? name + '=' + quote + resolved + quote : match;
        });
        output = output.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (match, quote, raw) => {
          const resolved = resolve(raw);
          return resolved ? 'url("' + resolved + '")' : match;
        });
        return output;
      }

      function patchSetter(proto, property) {
        if (!proto) return;
        try {
          const descriptor = Object.getOwnPropertyDescriptor(proto, property);
          if (!descriptor || typeof descriptor.set !== 'function' || descriptor.configurable === false) return;
          Object.defineProperty(proto, property, {
            configurable: descriptor.configurable,
            enumerable: descriptor.enumerable,
            get: descriptor.get,
            set(value) {
              if (typeof value === 'string') {
                const resolved = resolve(value);
                if (resolved) value = resolved;
              }
              return descriptor.set.call(this, value);
            }
          });
        } catch (_) {}
      }

      function patchHtmlProperty(ctor, property) {
        try { patchSetter(ctor && ctor.prototype, property); } catch (_) {}
      }

      patchHtmlProperty(window.HTMLImageElement, 'src');
      patchHtmlProperty(window.HTMLScriptElement, 'src');
      patchHtmlProperty(window.HTMLLinkElement, 'href');
      patchHtmlProperty(window.HTMLMediaElement, 'src');
      patchHtmlProperty(window.HTMLSourceElement, 'src');
      patchHtmlProperty(window.HTMLIFrameElement, 'src');
      patchHtmlProperty(window.HTMLVideoElement, 'poster');
      patchHtmlProperty(window.HTMLEmbedElement, 'src');
      patchHtmlProperty(window.HTMLObjectElement, 'data');
      patchHtmlProperty(window.HTMLInputElement, 'src');
      patchHtmlProperty(window.HTMLTrackElement, 'src');
      patchHtmlProperty(window.HTMLAnchorElement, 'href');
      patchHtmlProperty(window.HTMLAreaElement, 'href');

      try {
        const NativeRequest = window.Request;
        if (typeof NativeRequest === 'function') {
          function PatchedRequest(input, init) {
            let mapped = input;
            try {
              if (typeof input === 'string') mapped = resolve(input) || input;
              else if (typeof URL !== 'undefined' && input instanceof URL) mapped = resolve(input.href) || input;
              else if (input instanceof NativeRequest) mapped = resolve(input.url) || input;
            } catch (_) {}
            return new NativeRequest(mapped, init);
          }
          PatchedRequest.prototype = NativeRequest.prototype;
          try { Object.setPrototypeOf(PatchedRequest, NativeRequest); } catch (_) {}
          window.Request = PatchedRequest;
        }
      } catch (_) {}

      try {
        const originalFetch = window.fetch;
        if (typeof originalFetch === 'function') {
          window.fetch = function patchedFetch(input, init) {
            let mapped = input;
            try {
              if (typeof input === 'string') {
                mapped = resolve(input) || input;
              } else if (typeof URL !== 'undefined' && input instanceof URL) {
                mapped = resolve(input.href) || input;
              } else if (typeof Request !== 'undefined' && input instanceof Request) {
                const resolved = resolve(input.url);
                if (resolved) {
                  try { mapped = new Request(resolved, input); }
                  catch (_) { mapped = resolved; }
                }
              }
            } catch (_) {}
            return originalFetch.call(this, mapped, init);
          };
        }
      } catch (_) {}

      try {
        const originalOpen = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function patchedOpen(method, url) {
          const args = Array.prototype.slice.call(arguments);
          try {
            const resolved = resolve(String(url));
            if (resolved) args[1] = resolved;
          } catch (_) {}
          return originalOpen.apply(this, args);
        };
      } catch (_) {}

      try {
        const originalSetAttribute = Element.prototype.setAttribute;
        Element.prototype.setAttribute = function patchedSetAttribute(name, value) {
          try { value = mapAttribute(String(name), value); } catch (_) {}
          return originalSetAttribute.call(this, name, value);
        };
      } catch (_) {}

      try {
        const originalInsertAdjacentHTML = Element.prototype.insertAdjacentHTML;
        if (typeof originalInsertAdjacentHTML === 'function') {
          Element.prototype.insertAdjacentHTML = function patchedInsertAdjacentHTML(position, text) {
            return originalInsertAdjacentHTML.call(this, position, mapHtmlString(String(text)));
          };
        }
      } catch (_) {}

      for (const property of ['innerHTML', 'outerHTML']) {
        try {
          const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, property);
          if (!descriptor || typeof descriptor.set !== 'function' || descriptor.configurable === false) continue;
          Object.defineProperty(Element.prototype, property, {
            configurable: descriptor.configurable,
            enumerable: descriptor.enumerable,
            get: descriptor.get,
            set(value) {
              if (typeof value === 'string') value = mapHtmlString(value);
              return descriptor.set.call(this, value);
            }
          });
        } catch (_) {}
      }

      for (const method of ['write', 'writeln']) {
        try {
          const original = Document.prototype[method];
          if (typeof original !== 'function') continue;
          Document.prototype[method] = function patchedDocumentWrite() {
            const args = Array.prototype.slice.call(arguments).map(value => typeof value === 'string' ? mapHtmlString(value) : value);
            return original.apply(this, args);
          };
        } catch (_) {}
      }

      try {
        const OriginalAudio = window.Audio;
        if (typeof OriginalAudio === 'function') {
          function PatchedAudio(src) {
            const audio = new OriginalAudio();
            if (src !== undefined) audio.src = src;
            return audio;
          }
          PatchedAudio.prototype = OriginalAudio.prototype;
          try { Object.setPrototypeOf(PatchedAudio, OriginalAudio); } catch (_) {}
          window.Audio = PatchedAudio;
        }
      } catch (_) {}

      try {
        const OriginalWorker = window.Worker;
        if (typeof OriginalWorker === 'function') {
          function PatchedWorker(scriptURL, options) {
            let mapped = scriptURL;
            try {
              if (typeof scriptURL === 'string') mapped = resolve(scriptURL) || scriptURL;
              else if (typeof URL !== 'undefined' && scriptURL instanceof URL) mapped = resolve(scriptURL.href) || scriptURL;
            } catch (_) {}
            return new OriginalWorker(mapped, options);
          }
          PatchedWorker.prototype = OriginalWorker.prototype;
          try { Object.setPrototypeOf(PatchedWorker, OriginalWorker); } catch (_) {}
          window.Worker = PatchedWorker;
        }
      } catch (_) {}

      try {
        const memoryCaches = Object.create(null);
        function cacheKeyOf(request) {
          if (typeof request === 'string') return request;
          if (request && typeof request.url === 'string') return request.url;
          return String(request);
        }
        function createMemoryCache() {
          const store = new Map();
          return {
            async match(request) { return store.has(cacheKeyOf(request)) ? store.get(cacheKeyOf(request)).clone() : undefined; },
            async put(request, response) { store.set(cacheKeyOf(request), response.clone()); },
            async delete(request) { return store.delete(cacheKeyOf(request)); },
            async keys() { return Array.from(store.keys(), key => new Request(key)); },
            async matchAll() { return Array.from(store.values(), response => response.clone()); },
            async add(request) {
              const key = cacheKeyOf(request);
              const response = await window.fetch(key);
              if (response && response.ok) store.set(key, response.clone());
            },
            async addAll(requests) { for (const request of requests) await this.add(request); }
          };
        }
        const cacheStorageShim = {
          async open(name) {
            const key = String(name || 'default');
            if (!memoryCaches[key]) memoryCaches[key] = createMemoryCache();
            return memoryCaches[key];
          },
          async has(name) { return Object.prototype.hasOwnProperty.call(memoryCaches, String(name || 'default')); },
          async delete(name) { return delete memoryCaches[String(name || 'default')]; },
          async keys() { return Object.keys(memoryCaches); },
          async match(request) {
            for (const name of Object.keys(memoryCaches)) {
              const result = await memoryCaches[name].match(request);
              if (result) return result;
            }
            return undefined;
          }
        };
        try { Object.defineProperty(window, 'caches', { configurable: true, enumerable: true, value: cacheStorageShim }); }
        catch (_) { try { window.caches = cacheStorageShim; } catch (_) {} }
      } catch (_) {}

      function mapCssText(text) {
        if (typeof text !== 'string' || text.indexOf('url(') < 0) return text;
        return text.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (match, quote, raw) => {
          const mapped = resolve(raw);
          return mapped ? 'url("' + mapped + '")' : match;
        });
      }

      try {
        const NativeURL = window.URL;
        if (typeof NativeURL === 'function') {
          function PatchedURL(url, base) {
            if (base !== undefined && /^blob:/i.test(String(base))) {
              try { return new NativeURL(url, 'https://gameasset.local/'); }
              catch (_) {}
            }
            return new NativeURL(url, base);
          }
          PatchedURL.prototype = NativeURL.prototype;
          try { Object.setPrototypeOf(PatchedURL, NativeURL); } catch (_) {}
          window.URL = PatchedURL;
        }
      } catch (_) {}

      try {
        const originalAppendChild = Node.prototype.appendChild;
        Node.prototype.appendChild = function patchedAppendChild(child) {
          try {
            if (this && this.tagName && String(this.tagName).toLowerCase() === 'style' && child && child.nodeType === 3) {
              const mapped = mapCssText(child.nodeValue || '');
              if (mapped !== child.nodeValue) child.nodeValue = mapped;
            }
          } catch (_) {}
          return originalAppendChild.call(this, child);
        };
        const textContentDescriptor = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
        if (textContentDescriptor && typeof textContentDescriptor.set === 'function') {
          Object.defineProperty(Node.prototype, 'textContent', {
            configurable: true,
            enumerable: textContentDescriptor.enumerable,
            get: textContentDescriptor.get,
            set(value) {
              try {
                if (typeof value === 'string' && this.nodeType === 1 && this.tagName && String(this.tagName).toLowerCase() === 'style') {
                  value = mapCssText(value);
                }
              } catch (_) {}
              return textContentDescriptor.set.call(this, value);
            }
          });
        }
      } catch (_) {}

      window.__gameAssetResolve = resolve;
    }
  }

  const api = Object.freeze({
    isSupported: () => typeof indexedDB !== 'undefined' && 'serviceWorker' in navigator,
    ensureWorker,
    waitForController,
    loadSavedFolders,
    saveGame,
    removeGame,
    offlineUrl,
    buildSingleFile,
    downloadBlob,
    safeFilename,
    guessMime
  });

  Object.defineProperty(window, 'HummingbirdGameOffline', {
    configurable: false,
    enumerable: false,
    value: api,
    writable: false
  });
})();
