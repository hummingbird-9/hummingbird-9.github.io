// Builds the game list from the repository folders and cover files.
// No catalog.json is used: folder names come from the repo tree, covers from
// the cover manifest, and parts from the partition plan.

const OWNER = "hummingbird-9";
const REPO = "games";
const BRANCH = "main";
const RAW_ROOT = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/`;
const TREE_API_URL = `https://api.github.com/repos/${OWNER}/${REPO}/git/trees/${BRANCH}`;

const IGNORED_FOLDERS = new Set([
  ".cdn",
  ".github",
  "cloudflare",
  "PolyTrack  0.6.3 Ranked",
  "repair-reports",
  "scripts",
  "third-party-licenses"
]);

const HTML_OVERRIDES = {
  "Bergentruck": ["BERGENTRUCK_201X.html"],
  "Minesweeper Plus": ["MinesweeperPlus.html"]
};

const GAME_OVERRIDES = {
  "Morrowind": {
    title: "Elder Scrolls 3: Morrowind",
    coverPath: "cover.webp",
    coverPart: 2,
    coverPartReady: true,
    coverManifestKnown: true,
    coverUrl: "covers/Morrowind.webp",
    searchText: "morrowind elder scrolls 3: morrowind"
  }
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type, Range, If-Range, If-None-Match",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, ETag, Last-Modified",
  "Access-Control-Max-Age": "86400",
  "Cross-Origin-Resource-Policy": "cross-origin"
};
const CDN_ASSET_PREFIX = "/cdn-asset/";

let gamesCache = null;
let gamesCacheUntil = 0;

function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
      ...headers
    }
  });
}

function defaultCache() {
  return typeof caches !== "undefined" && caches.default ? caches.default : null;
}

async function cacheMatchText(url) {
  const cache = defaultCache();
  if (!cache) return null;
  try {
    const hit = await cache.match(new Request(url, { method: "GET" }));
    return hit ? await hit.text() : null;
  } catch (_) {
    return null;
  }
}

function cachePutText(url, text, ctx, cacheSeconds) {
  const cache = defaultCache();
  if (!cache || !ctx || typeof ctx.waitUntil !== "function") return;
  try {
    ctx.waitUntil(cache.put(new Request(url, { method: "GET" }), new Response(text, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": `public, max-age=${cacheSeconds}`
      }
    })));
  } catch (_) {}
}

async function fetchTextCached(url, ctx, cacheSeconds = 900, headers = {}) {
  const cached = await cacheMatchText(url);
  if (cached !== null) return cached;
  const response = await fetch(url, {
    headers: {
      "Accept": "*/*",
      "User-Agent": "Hummingbird-CDN-Games",
      ...headers
    }
  });
  if (!response.ok) throw new Error(`Request returned HTTP ${response.status}`);
  const text = await response.text();
  cachePutText(url, text, ctx, cacheSeconds);
  return text;
}

async function fetchJson(url, ctx, cacheSeconds = 900) {
  const text = await fetchTextCached(url, ctx, cacheSeconds, { "Accept": "application/json" });
  return JSON.parse(text);
}

function titleFor(folder) {
  return folder
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b([a-z])/g, letter => letter.toUpperCase());
}

async function fetchApiTreeFolders(ctx) {
  try {
    const treeData = await fetchJson(TREE_API_URL, ctx, 600);
    if (treeData && !treeData.truncated && Array.isArray(treeData.tree)) {
      return treeData.tree
        .filter(entry => entry && entry.type === "tree" && typeof entry.path === "string")
        .map(entry => ({ folder: entry.path, sha: typeof entry.sha === "string" ? entry.sha : "" }));
    }
  } catch (_) {}
  return [];
}

async function rootHtmlFiles(sha, folder, ctx) {
  if (!sha) return [];
  try {
    const manifest = await fetchJson(
      `${RAW_ROOT}.cdn/file-lists/${encodeURIComponent(sha)}.json`,
      ctx
    );
    const files = Array.isArray(manifest && manifest.files) ? manifest.files : [];
    const prefix = `${folder}/`;
    const htmlFiles = [];
    for (const item of files) {
      if (!item || typeof item.path !== "string" || !item.path.startsWith(prefix)) continue;
      const relative = item.path.slice(prefix.length);
      if (relative && !relative.includes("/") && /\.html?$/i.test(relative) && !htmlFiles.includes(relative)) {
        htmlFiles.push(relative);
      }
    }
    return htmlFiles.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
  } catch (_) {
    return [];
  }
}

async function buildGames(ctx) {
  const [coverManifest, partitionPlan] = await Promise.all([
    fetchJson(`${RAW_ROOT}.cdn/cover-manifest.json`, ctx).catch(() => null),
    fetchJson(`${RAW_ROOT}.cdn/partition-plan.json`, ctx).catch(() => null)
  ]);
  const hasCoverManifest = Boolean(coverManifest && coverManifest.covers && typeof coverManifest.covers === "object");
  const covers = hasCoverManifest ? coverManifest.covers : {};
  const coverParts = hasCoverManifest && coverManifest.coverParts && typeof coverManifest.coverParts === "object"
    ? coverManifest.coverParts : {};
  const folderParts = partitionPlan && partitionPlan.folderParts && typeof partitionPlan.folderParts === "object"
    ? partitionPlan.folderParts : {};
  const coverComplete = Boolean(hasCoverManifest && coverManifest.complete === true);

  const inventoryShas = new Map();
  if (partitionPlan && Array.isArray(partitionPlan.folderInventory)) {
    for (const item of partitionPlan.folderInventory) {
      if (item && typeof item.folder === "string" && typeof item.sha === "string") inventoryShas.set(item.folder, item.sha);
    }
  }

  const folderNames = new Set();
  if (partitionPlan && Array.isArray(partitionPlan.folderInventory)) {
    for (const item of partitionPlan.folderInventory) {
      if (item && typeof item.folder === "string" && item.folder) folderNames.add(item.folder);
    }
  }
  for (const folder of Object.keys(covers)) {
    if (typeof folder === "string" && folder) folderNames.add(folder);
  }
  let folders = [...folderNames]
    .filter(folder => !folder.startsWith(".") && !IGNORED_FOLDERS.has(folder))
    .map(folder => ({ folder, sha: inventoryShas.get(folder) || "" }));
  if (!folders.length) {
    // Use the API tree only when the partition plan is unavailable.
    folders = (await fetchApiTreeFolders(ctx))
      .filter(entry => entry.folder && !entry.folder.startsWith(".") && !IGNORED_FOLDERS.has(entry.folder));
  }
  if (!folders.length) throw new Error("Could not read the game folder list.");

  const coverless = new Map();
  if (hasCoverManifest) {
    const missing = folders.filter(entry => !Object.prototype.hasOwnProperty.call(covers, entry.folder));
    await Promise.all(missing.map(async entry => {
      const sha = entry.sha || inventoryShas.get(entry.folder) || "";
      const htmlFiles = await rootHtmlFiles(sha, entry.folder, ctx);
      if (htmlFiles.length) coverless.set(entry.folder, htmlFiles);
    }));
  }

  const games = [];
  for (const entry of folders) {
    const folder = entry.folder;
    const hasCover = Object.prototype.hasOwnProperty.call(covers, folder) &&
      typeof covers[folder] === "string" && covers[folder];
    if (hasCoverManifest && !hasCover && !coverless.has(folder)) continue;

    const title = titleFor(folder);
    const rawPart = folderParts[folder];
    const cdnPart = Number.isInteger(rawPart) && rawPart >= 1 && rawPart <= 12 ? rawPart : null;
    const rawCoverPart = coverParts[folder];
    const coverPart = Number.isInteger(rawCoverPart) && rawCoverPart >= 1 && rawCoverPart <= 12
      ? rawCoverPart : cdnPart;
    const htmlFiles = HTML_OVERRIDES[folder] || coverless.get(folder) || ["index.html"];

    const game = {
      folder,
      title,
      htmlFiles,
      ...(cdnPart ? { cdnPart, cdnPartReady: true } : {}),
      coverPath: hasCover ? covers[folder] : "",
      ...(hasCover && coverPart ? { coverPart, coverPartReady: true } : {}),
      coverManifestKnown: coverComplete,
      searchText: folder === "GTA-San-Andreas"
        ? "gta san andreas grand theft auto san andreas gta sa"
        : `${folder} ${title}`.toLowerCase()
    };
    if (Object.prototype.hasOwnProperty.call(GAME_OVERRIDES, folder)) Object.assign(game, GAME_OVERRIDES[folder]);
    games.push(game);
  }

  // San Andreas is served from its own repository, so it is not in the games tree.
  if (!games.some(game => game.folder === "GTA-San-Andreas") &&
      (Object.prototype.hasOwnProperty.call(covers, "GTA-San-Andreas") ||
       Object.prototype.hasOwnProperty.call(folderParts, "GTA-San-Andreas"))) {
    const rawPart = folderParts["GTA-San-Andreas"];
    const part = Number.isInteger(rawPart) && rawPart >= 1 && rawPart <= 12 ? rawPart : 5;
    games.push({
      folder: "GTA-San-Andreas",
      title: "GTA San Andreas",
      htmlFiles: ["index.html"],
      cdnPart: part,
      cdnPartReady: true,
      coverPath: typeof covers["GTA-San-Andreas"] === "string" && covers["GTA-San-Andreas"]
        ? covers["GTA-San-Andreas"] : "cover.webp",
      coverPart: part,
      coverPartReady: true,
      coverManifestKnown: true,
      searchText: "gta san andreas grand theft auto san andreas gta sa"
    });
  }

  games.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
  return { version: 1, generatedAt: new Date().toISOString(), complete: true, games };
}

async function serveGames(request, ctx) {
  try {
    if (!gamesCache || Date.now() >= gamesCacheUntil) {
      // Build with this request's context. Sharing an in-flight promise across
      // requests can fail when the first request ends before the build does.
      const data = await buildGames(ctx);
      gamesCache = data;
      gamesCacheUntil = Date.now() + 10 * 60 * 1000;
    }
    if (request.method === "HEAD") {
      return new Response(null, { status: 200, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
    }
    return jsonResponse(gamesCache);
  } catch (error) {
    if (gamesCache) return jsonResponse(gamesCache);
    return jsonResponse({ error: "Could not build the game folder list: " + String(error) }, 502, { "Cache-Control": "no-store" });
  }
}

async function serveCdnAsset(request, url) {
  const rest = url.pathname.slice(CDN_ASSET_PREFIX.length);
  const slash = rest.indexOf("/");
  const partName = slash < 0 ? rest : rest.slice(0, slash);
  const match = /^pt(1[0-2]|[1-9])$/i.exec(partName);
  if (slash < 0 || !match) {
    return jsonResponse({ error: "Use /cdn-asset/pt1/... through /cdn-asset/pt12/... to fetch CDN assets." }, 404, { "Cache-Control": "no-store" });
  }
  const relativePath = rest.slice(slash);
  if (!relativePath || relativePath === "/") {
    return jsonResponse({ error: "Missing asset path." }, 400, { "Cache-Control": "no-store" });
  }
  const upstreamUrl = "https://cdn-pt" + Number(match[1]) + ".humming6ird-9.workers.dev" + relativePath + url.search;
  const upstreamHeaders = new Headers();
  for (const name of ["range", "if-range", "if-none-match", "accept"]) {
    const value = request.headers.get(name);
    if (value) upstreamHeaders.set(name, value);
  }
  upstreamHeaders.set("Accept-Encoding", "identity");
  let upstream;
  try {
    upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers: upstreamHeaders,
      redirect: "follow"
    });
  } catch (error) {
    return jsonResponse({ error: "The CDN part could not be reached." }, 502, { "Cache-Control": "no-store" });
  }
  const headers = new Headers();
  for (const name of ["content-type", "accept-ranges", "etag", "last-modified", "cache-control"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!upstream.headers.get("content-encoding")) {
    for (const name of ["content-length", "content-range"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
  }
  if (!headers.has("cache-control")) headers.set("cache-control", "public, max-age=300");
  for (const [name, value] of Object.entries(CORS)) headers.set(name, value);
  const body = request.method === "HEAD" ? null : upstream.body;
  return new Response(body, { status: upstream.status, statusText: upstream.statusText, headers });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD, OPTIONS", ...CORS } });
    }
    if (url.pathname.startsWith(CDN_ASSET_PREFIX)) {
      return serveCdnAsset(request, url);
    }
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (path === "/" || path === "/games" || path === "/.cdn/games") {
      return serveGames(request, ctx);
    }
    return jsonResponse({ error: "Not found. Use /.cdn/games to get the game list." }, 404, { "Cache-Control": "no-store" });
  }
};
