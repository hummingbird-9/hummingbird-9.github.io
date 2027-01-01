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
