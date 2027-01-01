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
    const extra = fields[2] ? JSON.parse(fields[2]) : null;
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
