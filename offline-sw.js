'use strict';

const OFFLINE_PREFIX = '/offline-games/';
const SYNC_PREFIX = '/offline-games-sync/';
const DB_NAME = 'hummingbird-offline-games';
const DB_VERSION = 1;
const GAME_STORE = 'games';
const FILE_STORE = 'files';
const SHELL_CACHE = 'hummingbird-offline-shell-v20261230-5';
const ISOLATED_PATHS = new Set(['/games.html', '/games', '/games/']);
const ISOLATED_GAME_FOLDER = 'Morrowind';
const SHELL_PATHS = [
  '/games.html',
  '/games-page.js',
  '/games-data-store.js',
  '/games-offline.js',
  '/global-utils.js',
  '/style.css',
  '/navigation.css',
  '/backgrounds/gradient/gradient-backgrounds.css',
  '/backgrounds/flat/flat-backgrounds.css',
  '/backgrounds/image/image-backgrounds.css',
  '/img/humming.png'
];
const SHELL_PATH_SET = new Set(SHELL_PATHS);
const SYNC_TEXT_EXTENSIONS = new Set([
  'txt', 'csv', 'tsv', 'json', 'xml', 'ini', 'cfg', 'yml', 'yaml', 'md',
  'svg', 'atlas', 'fnt', 'plist', 'glsl', 'vert', 'frag', 'wgsl', 'wast',
  'obj', 'mtl', 'map', 'webmanifest'
]);
const SYNC_FILE_LIMIT = 2 * 1024 * 1024;
const SYNC_TOTAL_LIMIT = 4 * 1024 * 1024;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.allSettled(SHELL_PATHS.map(async path => {
      try {
        const url = new URL(path, self.registration.scope).href;
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (response && response.ok) await cache.put(new Request(url), response);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const names = await caches.keys();
      await Promise.all(names
        .filter(name => name.startsWith('hummingbird-offline-shell-') && name !== SHELL_CACHE)
        .map(name => caches.delete(name)));
    } catch (_) {}
    await self.clients.claim();
  })());
});

function openDatabase() {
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
  });
}

function readOfflineFile(folder, path) {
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
    request.onerror = () => reject(request.error || new Error('Could not open offline storage.'));
    request.onsuccess = () => {
      const database = request.result;
      try {
        const transaction = database.transaction(FILE_STORE, 'readonly');
        const get = transaction.objectStore(FILE_STORE).get([folder, path]);
        get.onsuccess = () => resolve(get.result || null);
        get.onerror = () => reject(get.error || new Error('Could not read the offline file.'));
        transaction.oncomplete = () => { try { database.close(); } catch (_) {} };
        transaction.onabort = () => { try { database.close(); } catch (_) {} };
      } catch (error) {
        try { database.close(); } catch (_) {}
        reject(error);
      }
    };
  });
}

function readSyncRecords(folder) {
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
    request.onerror = () => reject(request.error || new Error('Could not open offline storage.'));
    request.onsuccess = () => {
      const database = request.result;
      try {
        const transaction = database.transaction([GAME_STORE, FILE_STORE], 'readonly');
        const gameRequest = transaction.objectStore(GAME_STORE).get(folder);
        const filesRequest = transaction.objectStore(FILE_STORE).index('folder').getAll(IDBKeyRange.only(folder));
        transaction.oncomplete = () => {
          try { database.close(); } catch (_) {}
          const game = gameRequest.result || null;
          const files = Array.isArray(filesRequest.result) ? filesRequest.result : [];
          resolve({ game, files });
        };
        transaction.onabort = () => {
          try { database.close(); } catch (_) {}
          reject(transaction.error || new Error('Could not read offline storage.'));
        };
      } catch (error) {
        try { database.close(); } catch (_) {}
        reject(error);
      }
    };
  });
}

function parseOfflineRequest(url) {
  if (!url.pathname.startsWith(OFFLINE_PREFIX)) return null;
  const rest = url.pathname.slice(OFFLINE_PREFIX.length);
  if (!rest) return null;
  const slash = rest.indexOf('/');
  const folderRaw = slash < 0 ? rest : rest.slice(0, slash);
  let fileRaw = slash < 0 ? 'index.html' : rest.slice(slash + 1);
  if (!fileRaw || fileRaw.endsWith('/')) fileRaw += 'index.html';
  try {
    const folder = decodeURIComponent(folderRaw);
    const file = fileRaw.split('/').map(decodeURIComponent).join('/');
    if (!folder || !file) return null;
    return { folder, file };
  } catch (_) {
    return null;
  }
}

function plainResponse(message, status) {
  return new Response(message, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function serveFileRecord(record, request) {
  const data = record.data;
  const length = data.byteLength;
  const headers = new Headers();
  headers.set('Content-Type', record.type || 'application/octet-stream');
  headers.set('Cache-Control', 'no-store');
  headers.set('Accept-Ranges', 'bytes');

  if (request.method === 'HEAD') {
    headers.set('Content-Length', String(length));
    return new Response(null, { status: 200, headers });
  }

  const range = request.headers.get('Range');
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
    if (match) {
      const rawStart = match[1];
      const rawEnd = match[2];
      let start;
      let end;
      if (!rawStart && rawEnd) {
        const suffix = Number(rawEnd);
        start = Math.max(0, length - suffix);
        end = length - 1;
      } else {
        start = rawStart ? Number(rawStart) : 0;
        end = rawEnd ? Math.min(Number(rawEnd), length - 1) : length - 1;
      }
      if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && end < length) {
        const slice = data.slice(start, end + 1);
        headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + length);
        headers.set('Content-Length', String(slice.byteLength));
        return new Response(slice, { status: 206, headers });
      }
      headers.set('Content-Range', 'bytes */' + length);
      return new Response(null, { status: 416, headers });
    }
  }

  headers.set('Content-Length', String(length));
  return new Response(data, { status: 200, headers });
}

function injectSyncShim(html, folder) {
  const shimUrl = SYNC_PREFIX + encodeURIComponent(folder) + '/shim.js';
  const tag = '<script src="' + shimUrl + '"></script>';
  if (/<head\b[^>]*>/i.test(html)) return html.replace(/<head\b[^>]*>/i, match => match + tag);
  if (/<html\b[^>]*>/i.test(html)) return html.replace(/<html\b[^>]*>/i, match => match + '<head>' + tag + '</head>');
  return tag + html;
}

function serveHtmlRecord(record, request, folder) {
  const html = injectSyncShim(new TextDecoder('utf-8').decode(record.data), folder);
  const bytes = new TextEncoder().encode(html);
  const headers = new Headers();
  headers.set('Content-Type', record.type || 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  headers.set('Content-Length', String(bytes.byteLength));
  if (request.method === 'HEAD') return new Response(null, { status: 200, headers });
  return new Response(bytes, { status: 200, headers });
}

async function serveOffline(url, request) {
  const parsed = parseOfflineRequest(url);
  if (!parsed) return plainResponse('Not found.', 404);
  try {
    const record = await readOfflineFile(parsed.folder, parsed.file);
    if (!record || !record.data) {
      return plainResponse('This game is not saved for offline play in this browser.', 404);
    }
    const type = String(record.type || '').toLowerCase();
    if (type.startsWith('text/html') || /\.html?$/i.test(parsed.file)) {
      return serveHtmlRecord(record, request, parsed.folder);
    }
    return serveFileRecord(record, request);
  } catch (error) {
    return plainResponse('Could not read offline game storage: ' + (error && error.message ? error.message : String(error)), 500);
  }
}

function syncExtensionOf(path) {
  const clean = String(path || '').split(/[?#]/)[0];
  const name = clean.slice(clean.lastIndexOf('/') + 1);
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function syncShimSource(folder, files) {
  const map = Object.create(null);
  for (const record of files) {
    if (!record || !record.path || !record.data) continue;
    if (!SYNC_TEXT_EXTENSIONS.has(syncExtensionOf(record.path))) continue;
    if (record.data.byteLength > SYNC_FILE_LIMIT) continue;
    map[folder + '/' + record.path] = [
      record.type || 'application/octet-stream',
      bytesToBase64(new Uint8Array(record.data))
    ];
  }
  const payload = JSON.stringify(map);
  return '(function () {\n' +
    '  var files = ' + payload + ';\n' +
    '  if (!window.XMLHttpRequest || !files) return;\n' +
    '  var proto = XMLHttpRequest.prototype;\n' +
    '  var nativeOpen = proto.open;\n' +
    '  var nativeSend = proto.send;\n' +
    '  function keyFor(url) {\n' +
    '    try {\n' +
    '      var resolved = new URL(url, document.baseURI);\n' +
    '      if (resolved.origin !== location.origin) return null;\n' +
    '      var prefix = "/offline-games/";\n' +
    '      if (resolved.pathname.indexOf(prefix) !== 0) return null;\n' +
    '      var rest = resolved.pathname.slice(prefix.length);\n' +
    '      var slash = rest.indexOf("/");\n' +
    '      var folderRaw = slash < 0 ? rest : rest.slice(0, slash);\n' +
    '      var fileRaw = slash < 0 ? "index.html" : rest.slice(slash + 1);\n' +
    '      if (!fileRaw || fileRaw.charAt(fileRaw.length - 1) === "/") fileRaw += "index.html";\n' +
    '      var folder = decodeURIComponent(folderRaw);\n' +
    '      var file = fileRaw.split("/").map(decodeURIComponent).join("/");\n' +
    '      var key = folder + "/" + file;\n' +
    '      return Object.prototype.hasOwnProperty.call(files, key) ? key : null;\n' +
    '    } catch (_) {\n' +
    '      return null;\n' +
    '    }\n' +
    '  }\n' +
    '  proto.open = function (method, url, async) {\n' +
    '    this.__hbOffline = null;\n' +
    '    if (async === false) {\n' +
    '      var key = keyFor(url);\n' +
    '      if (key) {\n' +
    '        this.__hbOffline = { key: key, url: String(url) };\n' +
    '        var args = Array.prototype.slice.call(arguments);\n' +
    '        args[2] = true;\n' +
    '        return nativeOpen.apply(this, args);\n' +
    '      }\n' +
    '    }\n' +
    '    return nativeOpen.apply(this, arguments);\n' +
    '  };\n' +
    '  proto.send = function () {\n' +
    '    var info = this.__hbOffline;\n' +
    '    if (!info) return nativeSend.apply(this, arguments);\n' +
    '    var xhr = this;\n' +
    '    var entry = files[info.key];\n' +
    '    var binary = atob(entry[1]);\n' +
    '    var bytes = new Uint8Array(binary.length);\n' +
    '    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);\n' +
    '    var mime = entry[0] || "application/octet-stream";\n' +
    '    var text = new TextDecoder("utf-8").decode(bytes);\n' +
    '    var responseType = xhr.responseType || "";\n' +
    '    var response;\n' +
    '    if (responseType === "arraybuffer") response = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);\n' +
    '    else if (responseType === "blob") response = new Blob([bytes], { type: mime });\n' +
    '    else if (responseType === "json") { try { response = JSON.parse(text); } catch (_) { response = null; } }\n' +
    '    else response = text;\n' +
    '    var headers = "content-type: " + mime + "\\r\\ncontent-length: " + bytes.length + "\\r\\n";\n' +
    '    function define(name, getter) {\n' +
    '      try { Object.defineProperty(xhr, name, { configurable: true, get: getter }); } catch (_) {}\n' +
    '    }\n' +
    '    define("readyState", function () { return 4; });\n' +
    '    define("status", function () { return 200; });\n' +
    '    define("statusText", function () { return "OK"; });\n' +
    '    define("responseURL", function () { return info.url; });\n' +
    '    define("responseText", function () { return text; });\n' +
    '    define("response", function () { return response; });\n' +
    '    define("getAllResponseHeaders", function () { return headers; });\n' +
    '    define("getResponseHeader", function (name) {\n' +
    '      var lower = String(name).toLowerCase();\n' +
    '      if (lower === "content-type") return mime;\n' +
    '      if (lower === "content-length") return String(bytes.length);\n' +
    '      return null;\n' +
    '    });\n' +
    '    setTimeout(function () {\n' +
    '      try { if (typeof xhr.onreadystatechange === "function") xhr.onreadystatechange(); } catch (_) {}\n' +
    '      try { if (typeof xhr.onload === "function") xhr.onload(); } catch (_) {}\n' +
    '      try { if (typeof xhr.onloadend === "function") xhr.onloadend(); } catch (_) {}\n' +
    '    }, 0);\n' +
    '  };\n' +
    '})();\n';
}

async function serveSyncShim(url) {
  let folder = '';
  try {
    const rest = url.pathname.slice(SYNC_PREFIX.length);
    const slash = rest.indexOf('/');
    const folderRaw = slash < 0 ? rest : rest.slice(0, slash);
    folder = decodeURIComponent(folderRaw);
  } catch (_) {}
  let files = [];
  if (folder) {
    try {
      const data = await readSyncRecords(folder);
      files = data.files;
    } catch (_) {}
  }
  const script = syncShimSource(folder, files);
  return new Response(script, {
    status: 200,
    headers: {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function shouldIsolateUrl(url) {
  if (!ISOLATED_PATHS.has(url.pathname)) return false;
  let game = '';
  try { game = url.searchParams.get('game') || ''; } catch (_) {}
  return game === ISOLATED_GAME_FOLDER;
}

function isolateResponse(response, url) {
  if (!response || !shouldIsolateUrl(url)) return response;
  if (response.status === 0 || response.type === 'opaqueredirect') return response;
  const headers = new Headers(response.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

// Adds COOP/COEP to games.html navigations: Morrowind needs SharedArrayBuffer inside the viewer.
async function handleShell(request, url) {
  return isolateResponse(await handleShellRaw(request, url), url);
}

async function handleShellRaw(request, url) {
  const cache = await caches.open(SHELL_CACHE);
  const key = new Request(url.origin + url.pathname);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(key, response.clone()).catch(() => {});
      return response;
    }
    const cached = await cache.match(key);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const fallback = await cache.match(new Request(new URL('/games.html', self.registration.scope).href));
      if (fallback) return fallback;
    }
    return response;
  } catch (error) {
    const cached = await cache.match(key);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const fallback = await cache.match(new Request(new URL('/games.html', self.registration.scope).href));
      if (fallback) return fallback;
    }
    throw error;
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' && request.method !== 'HEAD') return;
  let url;
  try { url = new URL(request.url); }
  catch (_) { return; }
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith(SYNC_PREFIX)) {
    event.respondWith(serveSyncShim(url));
    return;
  }

  if (url.pathname.startsWith(OFFLINE_PREFIX)) {
    event.respondWith(serveOffline(url, request));
    return;
  }

  const isGamesNavigation = request.mode === 'navigate' &&
    (url.pathname === '/games.html' || url.pathname === '/games' || url.pathname === '/games/');
  if (SHELL_PATH_SET.has(url.pathname) || isGamesNavigation) {
    event.respondWith(handleShell(request, url));
  }
});
