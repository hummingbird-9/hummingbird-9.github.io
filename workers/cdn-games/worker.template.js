// TEMPLATE: filled by scripts/build-games-workers.mjs. Do not edit worker.js directly.
// Serves the game catalog and the /cdn-asset/ proxy.
// The full game catalog is stored inside Cloudflare workers: this worker holds
// most of the compressed game list, and the proxy-games worker serves the rest
// from /__catalog-part. No GitHub repository or external data file is fetched.
// /cdn-asset/ptN/... fetches game files from the cdn-pt1..12 workers.

const CATALOG_A =
__CATALOG_A__;
const CATALOG_PART_URL = "https://proxy-games.humming6ird-9.workers.dev/__catalog-part";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type, Range, If-Range, If-None-Match",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, ETag, Last-Modified",
  "Access-Control-Max-Age": "86400",
  "Cross-Origin-Resource-Policy": "cross-origin"
};
const CDN_ASSET_PREFIX = "/cdn-asset/";

let catalogPromise = null;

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

function titleFor(folder) {
  return folder
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b([a-z])/g, letter => letter.toUpperCase());
}

function encodeCatalogFolder(folder) {
  return encodeURIComponent(folder).replace(/[!'()*]/g, character => "%" + character.charCodeAt(0).toString(16).toUpperCase());
}

async function loadCatalog() {
  const partResponse = await fetch(CATALOG_PART_URL);
  if (!partResponse.ok) throw new Error("Catalog part returned HTTP " + partResponse.status);
  const binary = atob(CATALOG_A + await partResponse.text());
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  const stream = new Response(bytes).body.pipeThrough(new DecompressionStream("gzip"));
  const text = await new Response(stream).text();
  const games = text.split("\n").map(line => {
    const fields = line.split("\t");
    const folder = fields[0];
    const cdnPart = Number(fields[1]) || 0;
    let flags = "";
    let extraField = "";
    if (fields[2] && fields[2].charAt(0) === "{") {
      extraField = fields[2];
    } else {
      flags = fields[2] || "";
      extraField = fields[3] || "";
    }
    const extra = extraField ? JSON.parse(extraField) : null;
    const title = extra && extra.t ? extra.t : titleFor(folder);
    const game = {
      folder,
      title,
      htmlFiles: extra && extra.h ? extra.h : ["index.html"]
    };
    if (cdnPart) {
      game.cdnPart = cdnPart;
      game.cdnPartReady = true;
    }
    game.coverPath = extra && Object.prototype.hasOwnProperty.call(extra, "c") ? extra.c : "cover.png";
    const coverPart = game.coverPath ? (extra && extra.cp ? extra.cp : cdnPart) : 0;
    if (coverPart) {
      game.coverPart = coverPart;
      game.coverPartReady = true;
    }
    game.coverManifestKnown = true;
    game.searchText = extra && extra.s ? extra.s : (folder + " " + title).toLowerCase();
    if (flags.indexOf("p") >= 0 && cdnPart) {
      game.proxyRoot = "https://proxy-games.humming6ird-9.workers.dev/play/pt" + cdnPart + "/" + encodeCatalogFolder(folder) + "/";
    }
    if (extra) {
      if (extra.u) game.coverUrl = extra.u;
      if (extra.p) game.proxyRoot = extra.p;
    }
    return game;
  });
  games.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
  return {
    version: 1,
    generatedAt: "2027-01-01T00:00:00.000Z",
    complete: true,
    games
  };
}

async function serveGames(request) {
  try {
    if (!catalogPromise) {
      catalogPromise = loadCatalog().catch(error => {
        catalogPromise = null;
        throw error;
      });
    }
    const data = await catalogPromise;
    if (request.method === "HEAD") {
      return new Response(null, { status: 200, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });
    }
    return jsonResponse(data);
  } catch (error) {
    return jsonResponse({ error: "Could not load the game catalog: " + String(error) }, 502, { "Cache-Control": "no-store" });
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
  async fetch(request) {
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
      return serveGames(request);
    }
    return jsonResponse({ error: "Not found. Use /.cdn/games to get the game list." }, 404, { "Cache-Control": "no-store" });
  }
};
