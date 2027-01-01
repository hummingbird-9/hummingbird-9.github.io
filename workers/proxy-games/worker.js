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

// Second part of the compressed game catalog. The cdn-games worker stores the
// first part and fetches this part from /__catalog-part, so the game list stays
// inside Cloudflare workers and does not use a GitHub repository.
const CATALOG_B =
  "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";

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
