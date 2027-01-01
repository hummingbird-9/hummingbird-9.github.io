// TEMPLATE: filled by scripts/build-games-workers.mjs. Do not edit worker.js directly.
// Serves the game catalog and the /cdn-asset/ proxy.
// The full game catalog is stored inside Cloudflare workers: this worker holds
// most of the compressed game list, and the proxy-games worker serves the rest
// from /__catalog-part. No GitHub repository or external data file is fetched.
// /cdn-asset/ptN/... fetches game files from the cdn-pt1..12 workers.

const CATALOG_A =
  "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";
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
