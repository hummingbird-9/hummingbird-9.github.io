// TEMPLATE: filled by scripts/build-games-workers.mjs. Do not edit worker.js directly.
const PUBLIC_HOST = "proxy-games.humming6ird-9.workers.dev";
const PUBLIC_ORIGIN = "https://" + PUBLIC_HOST;
const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
const HOP_BY_HOP = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade"];
const FRAME_ANCESTORS = "*";

const KRILLION = {
  key: "krillion",
  name: "Krillion",
  title: "Krillion",
  prefix: "",
  launchQuery: "",
  upstreamOrigin: "https://krillion.io",
  upstreamPath: "",
  upstreamHost: "krillion.io",
  rewriteOrigin: true,
  cover: "https://krillion.io/og.png"
};

const FIFTIETH_FLOOR = {
  key: "fiftieth-floor",
  name: "Fiftieth Floor",
  title: "The Last Elevator",
  prefix: "/fiftieth-floor",
  launchQuery: "?lang=en",
  upstreamOrigin: "https://tesaguridesu.com",
  upstreamPath: "/games/fiftieth-floor",
  upstreamHost: "tesaguridesu.com",
  rewriteOrigin: false,
  cover: "https://tesaguridesu.com/games/fiftieth-floor/media/fiftieth-floor-list-en-v1.jpg"
};

// Second part of the compressed game catalog. cdn-games stores the first part and
// reads this part from /__catalog-part, so the game list lives inside workers.
const CATALOG_B =
  "/GupHhsV/pOh9xDwDSA+jp9ch6ETID7L1MrUyx3LEDwJeK0WVqBJxf0VsgQDEX43VlLIsls/FX+e7TaWVml67IHiaeqMSEVXrGHdK53gKxCER1cK3cc7CxlvLeDd4LlFGqmHSFsfbfooiThf875wgfWtLCESDzndNiSnIZkCQ19FtkS6XeH/1rs/3mxctBsnf9K4aL/j67DhEmzqfeF++stfVmlxnJZ5rvRqoWxybJfHq+Qv6XbV/suLGMI3e95+Cx36jm0X/1yj3xplp3oO6JsD7fxZbztvoUNvO9/qQxcJ+s+60P2zLnTfQocudLkLO7Qros6F8tE5UZ/SqyP6yybHoLbTffkrfrzqVmc7cQ0Ulr2f5g/Swv3KeYoGUwyjxccDL5pzDDGRsZgbeiUBo008XYGmmujFrRAAzJtpD1P5pg9wGF5wiBDRVvqqtN7RfmOPQHOOryBUD6/QzqZWTW4SdISyyZJFZE5wzqfgS+uDe3duPNlnenFc4r2xKsz36d2fD/NeP/qB97cpU1OKluCPoxkoNCpWjVJiu0ocl2UurVmXfN5waqdK/aXM4Xe1LsuDwt0q+RK0M+udKcOwOfljlfxZqrVKwn34kHhd5kqb0lVSNleL1mp62KYKX5ibYN8IU28l+qBDUMHpPoYy0bAtAN2jAoxz5FqswgOF3iqpX9KYW7XB53DQjhwKmnyBusIglXlRL4IPpzM+vMFRXfjE07xchdcEOQScXwihfFpDxm5ALmcXplaDEbEFfMcRVWsybcy3ZBldkquSm9ziBduEH+cIRtv6uueUvAKVksMPI1Bc3FrRFXwGyMlAzX3J0ZSFkQbXMs/55snT9amzp++DO7Hd/Vz7KeIuRZcXkv230m/pMY6nHL/gxZEtNnczHM3uJ6PRdcS0VGqydKulguSo1WKj8hc02KC4vGK3B1hxuSLzEM3pK8kzwMiq9huJ/LAP3eU6fT3LgbXi5I08pBpvg2rMbXnl0Qx2aYzj" +
  "C8Kh9KbcbIH/3eodeNAb2G7gy2oLebnYQn7rnGSJ6aukIFlRiZ4seX0lf0vzK7B4/BUeKv6DnxxMT1/i52kvqsFu/fWx/jptdOj3rMac11+DFM0MehUc3ojC4KDzp+9gtf6qFkcztaiiYL4iq9o9vbr31Ym/sspEqRHeR7XoO5vdfrkZBllxK5f1m1f39OgrvloWqB630gxW5F++CDDJTGRMDatyj6rJPd6lI38rJN+FvB7s1ti1+47avwfRRxsliPsUb3MjSJEbtCXuQRbkT0WPFArbXDVjo1iGYMuA+FKsLN5z5YeROGFBxhqotjQiajZ/0qQwfHZU8GfwPQYg6IwB4pfpAsDP0gXgNLTG0Nl+feeh3RS11l9MafH5nSQ0GeRZNtS3mvcYKcve2sZ5895k+MYUhT4H1nJvbMLPa7LK1zfB7XJvrPPPn6HkPqHxEPdLSZylzzfNmr9I3PD7uc+bv5jUpIbvITR/Mbni5f+Fj4GpQSsxjZqGQef3FONOr5yYfInm1yMeKp5A4kat1wqn8v8B4XisJZJYAAA=";

const GAMES = [KRILLION, FIFTIETH_FLOOR];

function coverPathFor(game) {
  return (game.prefix || "") + "/cover.png";
}

function publicGames() {
  return GAMES.map(game => ({
    game: game.name,
    key: game.key,
    name: game.name,
    title: game.title || game.name,
    folder: game.name,
    prefix: game.prefix || "/",
    launchQuery: game.launchQuery || "",
    cover: coverPathFor(game),
    upstream: game.upstreamOrigin + game.upstreamPath
  }));
}

async function coverResponse(game, method) {
  try {
    const upstream = await fetch(game.cover, {
      headers: { Accept: "image/*" },
      cf: { cacheEverything: true, cacheTtl: 86400 }
    });
    if (!upstream.ok) throw new Error("HTTP " + upstream.status);
    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("Content-Type") || "image/png");
    headers.set("Cache-Control", "public, max-age=86400");
    headers.set("Access-Control-Allow-Origin", "*");
    return new Response(method === "HEAD" ? null : upstream.body, { status: 200, headers });
  } catch (error) {
    return new Response("Cover unavailable. " + (error?.message || "Unknown error."), {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
}

function isTextResponse(type) {
  return /^(?:text\/|application\/(?:javascript|x-javascript|json|manifest\+json|xml)|image\/svg\+xml)/i.test(type || "");
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function rewriteOriginReferences(value, game) {
  const host = escapeRegExp(game.upstreamHost);
  return String(value)
    .replace(new RegExp("https?:\\/\\/(?:www\\.)?" + host + "(?=[/:?#\"'\\s]|$)", "gi"), PUBLIC_ORIGIN)
    .replace(new RegExp("(^|[\\s\"'(=])\\/\\/(?:www\\.)?" + host + "(?=[/:?#\"'\\s]|$)", "gi"), "$1//" + PUBLIC_HOST);
}

function rewriteCookieDomain(cookie, host) {
  return cookie.replace(new RegExp(";\\s*domain=\\.?" + escapeRegExp(host) + "(?=;|$)", "ig"), "");
}

function rewriteFiftiethHtml(value) {
  return String(value)
    .replace(/href="\/pages\//g, 'href="' + FIFTIETH_FLOOR.upstreamOrigin + '/pages/')
    .replace(/(<a\b[^>]*\bid="back"[^>]*\bhref=")\/(?=")/g, "$1" + FIFTIETH_FLOOR.upstreamOrigin + "/");
}

function rewriteFiftiethScript(value) {
  return String(value).replace(
    "$('back').href='/?lang='+lang;",
    "$('back').href='" + FIFTIETH_FLOOR.upstreamOrigin + "/?lang='+lang;$('back').target='_blank';$('back').rel='noopener';"
  );
}

function resolveGame(pathname) {
  return pathname === FIFTIETH_FLOOR.prefix || pathname.startsWith(FIFTIETH_FLOOR.prefix + "/")
    ? FIFTIETH_FLOOR
    : KRILLION;
}

function buildUpstreamUrl(incoming, game) {
  const upstream = new URL(game.upstreamOrigin);
  if (!game.prefix) {
    upstream.pathname = incoming.pathname;
    upstream.search = incoming.search;
    return upstream;
  }
  const rest = incoming.pathname.slice(game.prefix.length) || "/";
  upstream.pathname = game.upstreamPath + (rest.startsWith("/") ? rest : "/" + rest);
  if (rest === "/" && !incoming.searchParams.has("lang")) {
    const params = new URLSearchParams(incoming.search);
    params.set("lang", "en");
    upstream.search = params.toString();
  } else {
    upstream.search = incoming.search;
  }
  return upstream;
}

function upstreamReferer(referer, game) {
  try {
    const parsed = new URL(referer);
    if (parsed.origin !== PUBLIC_ORIGIN) return referer;
    if (game.prefix) {
      if (parsed.pathname === game.prefix || parsed.pathname.startsWith(game.prefix + "/")) {
        const rest = parsed.pathname.slice(game.prefix.length) || "/";
        return game.upstreamOrigin + game.upstreamPath + (rest.startsWith("/") ? rest : "/" + rest) + parsed.search;
      }
      return game.upstreamOrigin + parsed.pathname + parsed.search;
    }
    return game.upstreamOrigin + parsed.pathname + parsed.search;
  } catch (_) {
    return referer;
  }
}

function rewriteRedirect(location, upstreamUrl, game) {
  if (!location) return location;
  try {
    const target = new URL(location, upstreamUrl);
    if (target.origin !== game.upstreamOrigin) return location;
    if (game.prefix) {
      if (target.pathname === game.upstreamPath || target.pathname.startsWith(game.upstreamPath + "/")) {
        const rest = target.pathname.slice(game.upstreamPath.length) || "/";
        return PUBLIC_ORIGIN + game.prefix + (rest.startsWith("/") ? rest : "/" + rest) + target.search + target.hash;
      }
      return target.href;
    }
    return PUBLIC_ORIGIN + target.pathname + target.search + target.hash;
  } catch (_) {
    return location;
  }
}

const CLEAN_MIME = {
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  json: "application/json; charset=utf-8",
  wasm: "application/wasm",
  swf: "application/x-shockwave-flash"
};

const CLEAN_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type, Range, If-Range, If-None-Match",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, ETag, Last-Modified",
  "Cross-Origin-Resource-Policy": "cross-origin"
};

function cleanTextResponse(message, status) {
  return new Response(message, {
    status,
    headers: { ...CLEAN_CORS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function pathExtension(value) {
  const match = /\.([a-z0-9]+)$/i.exec(String(value || ""));
  return match ? match[1].toLowerCase() : "";
}

// Some game loaders from gn-math hide a hostname allow-list check (XOR key 183, hex array).
// Re-encode that one token for the current worker hostname so the loader accepts proxy-games.
const HOST_LOCK_TOKEN = "d0d99adad6c3df99d0dec3dfc2d599ded8";
const HOST_LOCK_REPLACEMENT = Array.from(new TextEncoder().encode(PUBLIC_HOST), byte => (byte ^ 183).toString(16).padStart(2, "0")).join("");

// Rewrite blocked CDN URLs to local routes on this worker. The apostrophe lookahead keeps
// literal apostrophes inside paths such as "The World's Hardest Game.swf" while not eating
// the closing quote of single-quoted attributes or JavaScript strings.
function rewriteCdnUrls(value) {
  const text = String(value).replace(
    /(?:https?:)?\/\/((?:cdn|fastly|gcore|testingcf)\.jsdelivr\.net|(?:rawcdn|raw|bbcdn)\.githack\.com|cdn\.statically\.io|raw\.githubusercontent\.com|unpkg\.com)\/((?:[^\s"'<>()]|'(?=[A-Za-z0-9%]))+)/gi,
    (match, host, rest) => {
      const lower = host.toLowerCase();
      if (lower === "unpkg.com") return PUBLIC_ORIGIN + "/npm/" + rest;
      if (lower.indexOf("jsdelivr.net") >= 0) {
        if (rest.indexOf("npm/") === 0) return PUBLIC_ORIGIN + "/npm/" + rest.slice(4);
        if (rest.indexOf("gh/") !== 0) return match;
        const parts = rest.slice(3).split("/");
        const owner = parts.shift();
        const repoRef = parts.shift() || "";
        const at = repoRef.indexOf("@");
        const repo = at >= 0 ? repoRef.slice(0, at) : repoRef;
        const ref = at >= 0 ? repoRef.slice(at + 1) : "main";
        return PUBLIC_ORIGIN + "/gh/" + owner + "/" + repo + "/" + ref + (parts.length ? "/" + parts.join("/") : "");
      }
      if (lower.indexOf("statically.io") >= 0) {
        return rest.indexOf("gh/") === 0 ? PUBLIC_ORIGIN + "/gh/" + rest.slice(3) : match;
      }
      return PUBLIC_ORIGIN + "/gh/" + rest;
    }
  );
  return text.split(HOST_LOCK_TOKEN).join(HOST_LOCK_REPLACEMENT);
}

function rewritePlayHtml(html, part, folderSeg) {
  const folderPath = "/play/pt" + part + "/" + folderSeg + "/";
  const cdnBase = "https://cdn-pt" + part + ".humming6ird-9.workers.dev/" + folderSeg + "/";
  let out = rewriteCdnUrls(html);
  const sw = /serviceWorker|sw\.js/i.test(out);
  const localBase = sw ? folderPath : cdnBase;
  let baseHref = "";
  let hasBase = false;
  out = out.replace(/<base\b[^>]*>/i, tag => {
    hasBase = true;
    return tag.replace(/(\bhref\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i, (m, pre, d, s, u) => {
      const href = d ?? s ?? u ?? "";
      let next = /^\/(?:gh|npm)\//.test(href) || /^https?:\/\//i.test(href) ? href : localBase;
      baseHref = next;
      return pre + '"' + next + '"';
    });
  });
  if (!hasBase) {
    baseHref = localBase;
    const tag = '<base href="' + localBase + '">';
    out = /<head\b[^>]*>/i.test(out) ? out.replace(/<head\b[^>]*>/i, m => m + tag) : tag + out;
  }
  out = out.replace(/<meta\b[^>]*http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/gi, "");
  if (baseHref === localBase) {
    out = out.replace(
      /(<(?:script|link)\b[^>]*?\b(?:src|href)\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
      (m, pre, d, s, u) => {
        const value = (d ?? s ?? u ?? "").trim();
        if (!value) return m;
        if (/^https:\/\/cdn-pt(?:1[0-2]|[1-9])\.humming6ird-9\.workers\.dev\//i.test(value)) {
          try {
            const parsed = new URL(value);
            const marker = "/" + folderSeg + "/";
            if (parsed.pathname.startsWith(marker) && /\.(?:m?js|css)$/i.test(parsed.pathname)) {
              return pre + '"' + PUBLIC_ORIGIN + folderPath + parsed.pathname.slice(marker.length) + parsed.search + parsed.hash + '"';
            }
          } catch (_) {}
          return m;
        }
        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(value)) return m;
        if (!/\.(?:m?js|css)$/i.test(value.split(/[?#]/)[0])) return m;
        try {
          const target = new URL(value, "https://local.invalid" + folderPath);
          return pre + '"' + PUBLIC_ORIGIN + target.pathname + target.search + target.hash + '"';
        } catch (_) {
          return m;
        }
      }
    );
  }
  if (/\.swf\b/i.test(out)) {
    out = out.replace(/<object\b(?![^>]*\btype\s*=)([^>]*)>/gi, '<object type="application/x-shockwave-flash"$1>');
    out = out.replace(/<embed\b(?![^>]*\btype\s*=)(?=[^>]*\bsrc\s*=\s*(?:"[^"]*\.swf[^"]*"|'[^']*\.swf[^']*'))([^>]*)>/gi, '<embed type="application/x-shockwave-flash"$1>');
  }
  return out;
}

function upstreamRequestHeaders(request) {
  const headers = new Headers();
  for (const name of ["range", "if-range", "if-none-match", "accept"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("Accept-Encoding", "identity");
  return headers;
}

function fetchUpstream(url, request) {
  return fetch(url, {
    method: request.method === "HEAD" ? "HEAD" : "GET",
    headers: upstreamRequestHeaders(request),
    redirect: "follow"
  });
}

function copyUpstreamHeaders(upstream, forcedType) {
  const headers = new Headers(CLEAN_CORS);
  for (const name of ["accept-ranges", "etag", "last-modified", "cache-control", "content-disposition"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("Content-Type", forcedType || upstream.headers.get("content-type") || "application/octet-stream");
  if (!upstream.headers.get("content-encoding")) {
    for (const name of ["content-length", "content-range"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
  }
  return headers;
}

function stripLengthHeaders(headers) {
  headers.delete("Content-Length");
  headers.delete("Content-Range");
  headers.delete("Content-Encoding");
}

function upstreamFailure(status, label) {
  return cleanTextResponse(label + " returned HTTP " + status + ".", status === 404 ? 404 : 502);
}

async function servePlay(request, incoming) {
  const match = /^\/play\/pt(1[0-2]|[1-9])\/([^\/]+)(\/.*)?$/i.exec(incoming.pathname);
  if (!match) return cleanTextResponse("Use /play/pt1/... through /play/pt12/... to load a game.", 404);
  const part = Number(match[1]);
  const folderSeg = match[2];
  const rest = match[3] || "/";
  let upstream;
  try {
    upstream = await fetchUpstream("https://cdn-pt" + part + ".humming6ird-9.workers.dev/" + folderSeg + rest + incoming.search, request);
  } catch (_) {
    return cleanTextResponse("The CDN part could not be reached.", 502);
  }
  if (!upstream.ok && upstream.status !== 304 && upstream.status !== 206) return upstreamFailure(upstream.status, "The CDN part");
  const upstreamType = upstream.headers.get("content-type") || "";
  const ext = pathExtension(rest.split("/").filter(Boolean).pop() || "");
  const isHtml = rest === "/" || /^text\/html/i.test(upstreamType) || ext === "html" || ext === "htm";
  const isText = isHtml || ext === "js" || ext === "mjs" || ext === "css" || /^(?:text\/css|text\/javascript|application\/(?:javascript|x-javascript))/i.test(upstreamType);
  const forcedType = isHtml ? "text/html; charset=utf-8"
    : ext === "css" || /^text\/css/i.test(upstreamType) ? "text/css; charset=utf-8"
    : isText ? "text/javascript; charset=utf-8"
    : upstreamType || CLEAN_MIME[ext] || "application/octet-stream";
  const headers = copyUpstreamHeaders(upstream, forcedType);
  if (request.method === "HEAD") return new Response(null, { status: upstream.status, statusText: upstream.statusText, headers });
  const length = Number(upstream.headers.get("content-length") || 0);
  if (upstream.status === 200 && isText && !request.headers.has("range") && length < 4_000_000) {
    let text = await upstream.text();
    text = isHtml ? rewritePlayHtml(text, part, folderSeg) : rewriteCdnUrls(text);
    stripLengthHeaders(headers);
    headers.set("Cache-Control", "no-cache");
    return new Response(text, { status: 200, headers });
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}

async function finishRawResponse(request, upstream, filePath) {
  const upstreamType = upstream.headers.get("content-type") || "";
  const ext = pathExtension(filePath);
  let forcedType = CLEAN_MIME[ext] || upstreamType || "application/octet-stream";
  if (upstreamType && !CLEAN_MIME[ext] && !/^text\/plain/i.test(upstreamType)) forcedType = upstreamType;
  const headers = copyUpstreamHeaders(upstream, forcedType);
  if (request.method === "HEAD") return new Response(null, { status: upstream.status, statusText: upstream.statusText, headers });
  const isText = ext === "js" || ext === "mjs" || ext === "css" || ext === "html" || ext === "htm" ||
    /^(?:text\/(?:html|css|javascript)|application\/(?:javascript|x-javascript))/i.test(upstreamType);
  const length = Number(upstream.headers.get("content-length") || 0);
  if (upstream.status === 200 && isText && !request.headers.has("range") && length < 4_000_000) {
    const text = rewriteCdnUrls(await upstream.text());
    stripLengthHeaders(headers);
    headers.set("Content-Type", ext === "css" || /^text\/css/i.test(upstreamType) ? "text/css; charset=utf-8"
      : ext === "html" || ext === "htm" || /^text\/html/i.test(upstreamType) ? "text/html; charset=utf-8"
      : "text/javascript; charset=utf-8");
    return new Response(text, { status: 200, headers });
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}

async function serveRaw(request, incoming) {
  const segs = incoming.pathname.slice(4).split("/");
  if (segs.length < 3 || !segs[0] || !segs[1] || !segs[2]) return cleanTextResponse("Use /gh/owner/repo/ref/path to load a file.", 400);
  const owner = segs[0], repo = segs[1], ref = segs[2];
  let tail = segs.slice(3).join("/");
  if (!tail || tail.endsWith("/")) tail += "index.html";
  const rawUrl = refName => "https://raw.githubusercontent.com/" + owner + "/" + repo + "/" + refName + "/" + tail + incoming.search;
  let upstream;
  try {
    upstream = await fetchUpstream(rawUrl(ref), request);
    if (upstream.status === 404 && ref === "main") {
      const retry = await fetchUpstream(rawUrl("master"), request);
      if (retry.status !== 404) upstream = retry;
    }
  } catch (_) {
    return cleanTextResponse("The file host could not be reached.", 502);
  }
  if (!upstream.ok && upstream.status !== 304 && upstream.status !== 206) return upstreamFailure(upstream.status, "The file host");
  return finishRawResponse(request, upstream, tail);
}

async function serveUnpkg(request, incoming) {
  const rest = incoming.pathname.slice(5);
  if (!rest) return cleanTextResponse("Missing npm package path.", 400);
  let upstream;
  try {
    upstream = await fetchUpstream("https://unpkg.com/" + rest + incoming.search, request);
  } catch (_) {
    return cleanTextResponse("The npm file host could not be reached.", 502);
  }
  let finalUrl = null;
  try { finalUrl = new URL(upstream.url); } catch (_) {}
  if (finalUrl && finalUrl.pathname.slice(1) !== rest) {
    return Response.redirect(PUBLIC_ORIGIN + "/npm/" + finalUrl.pathname.slice(1) + (incoming.search || ""), 302);
  }
  if (!upstream.ok && upstream.status !== 304 && upstream.status !== 206) return upstreamFailure(upstream.status, "The npm file host");
  return finishRawResponse(request, upstream, rest);
}

async function serveCleanRoute(request, incoming) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CLEAN_CORS });
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed.", { status: 405, headers: { Allow: "GET, HEAD, OPTIONS", ...CLEAN_CORS } });
  }
  if (incoming.pathname.startsWith("/play/")) return servePlay(request, incoming);
  if (incoming.pathname.startsWith("/gh/")) return serveRaw(request, incoming);
  return serveUnpkg(request, incoming);
}


export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    if (incoming.pathname === "/__catalog-part") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method not allowed.", { status: 405, headers: { Allow: "GET, HEAD" } });
      }
      return new Response(request.method === "HEAD" ? null : CATALOG_B, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, max-age=86400"
        }
      });
    }
    if (incoming.pathname.startsWith("/play/") || incoming.pathname.startsWith("/gh/") || incoming.pathname.startsWith("/npm/")) {
      return serveCleanRoute(request, incoming);
    }
    if (incoming.pathname === "/__health" || incoming.pathname === "/__games") {
      return Response.json({
        ok: true,
        worker: "proxy-games",
        game: KRILLION.name,
        upstream: KRILLION.upstreamOrigin,
        games: publicGames()
      }, {
        headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" }
      });
    }
    const coverGame = GAMES.find(game => incoming.pathname === coverPathFor(game));
    if (coverGame && (request.method === "GET" || request.method === "HEAD")) {
      return coverResponse(coverGame, request.method);
    }
    if (incoming.pathname === FIFTIETH_FLOOR.prefix) {
      const target = new URL(incoming.href);
      target.pathname = FIFTIETH_FLOOR.prefix + "/";
      return Response.redirect(target.href, 308);
    }
    if (!ALLOWED_METHODS.has(request.method)) {
      return new Response("Method not allowed.", { status: 405, headers: { Allow: "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS" } });
    }

    const game = resolveGame(incoming.pathname);
    const upstreamUrl = buildUpstreamUrl(incoming, game);
    const requestHeaders = new Headers(request.headers);
    for (const name of HOP_BY_HOP) requestHeaders.delete(name);
    for (const name of ["host", "content-length", "accept-encoding"]) requestHeaders.delete(name);

    if (requestHeaders.get("Origin") === PUBLIC_ORIGIN) requestHeaders.set("Origin", game.upstreamOrigin);
    const referer = requestHeaders.get("Referer");
    if (referer) requestHeaders.set("Referer", upstreamReferer(referer, game));

    const init = { method: request.method, headers: requestHeaders, redirect: "manual" };
    if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;

    try {
      const upstreamResponse = await fetch(new Request(upstreamUrl.toString(), init));
      const headers = new Headers(upstreamResponse.headers);
      for (const name of HOP_BY_HOP) headers.delete(name);

      for (const name of ["content-security-policy", "content-security-policy-report-only"]) {
        const value = headers.get(name);
        if (value) {
          let policy = game.rewriteOrigin ? rewriteOriginReferences(value, game) : value;
          if (/frame-ancestors\s+[^;]+/i.test(policy)) {
            policy = policy.replace(/frame-ancestors\s+[^;]+/ig, "frame-ancestors " + FRAME_ANCESTORS);
          } else {
            policy += "; frame-ancestors " + FRAME_ANCESTORS;
          }
          headers.set(name, policy);
        }
      }
      headers.delete("X-Frame-Options");
      const location = headers.get("Location");
      if (location) headers.set("Location", rewriteRedirect(location, upstreamUrl, game));

      if (headers.get("Access-Control-Allow-Origin") === game.upstreamOrigin) {
        headers.set("Access-Control-Allow-Origin", PUBLIC_ORIGIN);
      }

      const cookies = typeof upstreamResponse.headers.getSetCookie === "function"
        ? upstreamResponse.headers.getSetCookie() : [];
      if (cookies.length) {
        headers.delete("Set-Cookie");
        for (const cookie of cookies) headers.append("Set-Cookie", rewriteCookieDomain(cookie, game.upstreamHost));
      } else {
        const cookie = headers.get("Set-Cookie");
        if (cookie) headers.set("Set-Cookie", rewriteCookieDomain(cookie, game.upstreamHost));
      }

      let body = upstreamResponse.body;
      const contentType = headers.get("Content-Type") || "";
      if (body && isTextResponse(contentType)) {
        let text = await upstreamResponse.text();
        if (game.key === "krillion") text = rewriteOriginReferences(text, game);
        else if (/^text\/html/i.test(contentType)) text = rewriteFiftiethHtml(text);
        else if (/javascript/i.test(contentType)) text = rewriteFiftiethScript(text);
        body = text;
        for (const name of ["Content-Length", "Content-Encoding", "Content-MD5", "ETag"]) headers.delete(name);
      }

      return new Response(body, { status: upstreamResponse.status, statusText: upstreamResponse.statusText, headers });
    } catch (error) {
      return new Response(game.name + " proxy upstream request failed. " + (error?.message || "Unknown upstream error."), {
        status: 502, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
      });
    }
  }
};
