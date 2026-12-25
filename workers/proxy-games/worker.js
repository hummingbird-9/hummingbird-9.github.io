const PUBLIC_HOST = "proxy-games.humming6ird-9.workers.dev";
const PUBLIC_ORIGIN = "https://" + PUBLIC_HOST;
const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
const HOP_BY_HOP = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade"];
const FRAME_ANCESTORS = "'self' https://ghp.hummingbird.rf.gd https://hummingbird-9.github.io https://humming.bob.is-great.net https://ghp.humming.html-5.me https://ghp.humming.nichesite.org https://ghp.humming.gt.tc https://ghp.humming.page.gd";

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
