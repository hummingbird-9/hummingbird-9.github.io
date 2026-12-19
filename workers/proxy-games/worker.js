const UPSTREAM_ORIGIN = "https://krillion.io";
const PUBLIC_HOST = "proxy-games.humming6ird-9.workers.dev";
const PUBLIC_ORIGIN = "https://" + PUBLIC_HOST;
const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
const HOP_BY_HOP = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade"];

function isTextResponse(type) {
  return /^(?:text\/|application\/(?:javascript|x-javascript|json|manifest\+json|xml)|image\/svg\+xml)/i.test(type || "");
}

function rewriteOriginReferences(value) {
  return String(value)
    .replace(/https?:\/\/(?:www\.)?krillion\.io(?=[/:?#"'\s]|$)/gi, PUBLIC_ORIGIN)
    .replace(/(^|[\s"'(=])\/\/(?:www\.)?krillion\.io(?=[/:?#"'\s]|$)/gi, "$1//" + PUBLIC_HOST);
}

function rewriteCookieDomain(cookie) {
  return cookie.replace(/;\s*domain=\.?krillion\.io(?=;|$)/ig, "");
}

function rewriteRedirect(location, upstreamUrl) {
  if (!location) return location;
  try {
    const target = new URL(location, upstreamUrl);
    if (target.origin !== UPSTREAM_ORIGIN) return location;
    return PUBLIC_ORIGIN + target.pathname + target.search + target.hash;
  } catch (_) { return location; }
}

export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    if (incoming.pathname === "/__health") {
      return Response.json({ok:true, worker:"proxy-games", game:"Krillion", upstream:UPSTREAM_ORIGIN}, {
        headers:{"Cache-Control":"no-store", "Access-Control-Allow-Origin":"*"}
      });
    }
    if (!ALLOWED_METHODS.has(request.method)) {
      return new Response("Method not allowed.", {status:405, headers:{Allow:"GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS"}});
    }

    const upstreamUrl = new URL(UPSTREAM_ORIGIN);
    upstreamUrl.pathname = incoming.pathname;
    upstreamUrl.search = incoming.search;
    const requestHeaders = new Headers(request.headers);
    for (const name of HOP_BY_HOP) requestHeaders.delete(name);
    for (const name of ["host", "content-length", "accept-encoding"]) requestHeaders.delete(name);

    // Translate this Worker's own origin/referrer for upstream same-origin checks.
    if (requestHeaders.get("Origin") === PUBLIC_ORIGIN) requestHeaders.set("Origin", UPSTREAM_ORIGIN);
    const referer = requestHeaders.get("Referer");
    if (referer) {
      try {
        const parsed = new URL(referer);
        if (parsed.origin === PUBLIC_ORIGIN) requestHeaders.set("Referer", UPSTREAM_ORIGIN + parsed.pathname + parsed.search);
      } catch (_) {}
    }

    const init = {method:request.method, headers:requestHeaders, redirect:"manual"};
    if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;

    try {
      const upstreamResponse = await fetch(new Request(upstreamUrl.toString(), init));
      const headers = new Headers(upstreamResponse.headers);
      for (const name of HOP_BY_HOP) headers.delete(name);

      // Allow the game to be embedded only by the Hummingbird games site.
      // This overrides Krillion's self-only frame policy for this dedicated proxy origin.
      const frameAncestors = "'self' https://ghp.hummingbird.rf.gd https://hummingbird-9.github.io https://humming.bob.is-great.net https://ghp.humming.html-5.me https://ghp.humming.nichesite.org https://ghp.humming.gt.tc https://ghp.humming.page.gd";
      for (const name of ["content-security-policy", "content-security-policy-report-only"]) {
        const value = headers.get(name);
        if (value) {
          let policy = rewriteOriginReferences(value);
          if (/frame-ancestors\s+[^;]+/i.test(policy)) {
            policy = policy.replace(/frame-ancestors\s+[^;]+/ig, "frame-ancestors " + frameAncestors);
          } else {
            policy += "; frame-ancestors " + frameAncestors;
          }
          headers.set(name, policy);
        }
      }
      // X-Frame-Options conflicts with the scoped frame-ancestors allow-list above.
      headers.delete("X-Frame-Options");
      const location = headers.get("Location");
      if (location) headers.set("Location", rewriteRedirect(location, upstreamUrl));

      if (headers.get("Access-Control-Allow-Origin") === UPSTREAM_ORIGIN) {
        headers.set("Access-Control-Allow-Origin", PUBLIC_ORIGIN);
      }

      const cookies = typeof upstreamResponse.headers.getSetCookie === "function"
        ? upstreamResponse.headers.getSetCookie() : [];
      if (cookies.length) {
        headers.delete("Set-Cookie");
        for (const cookie of cookies) headers.append("Set-Cookie", rewriteCookieDomain(cookie));
      } else {
        const cookie = headers.get("Set-Cookie");
        if (cookie) headers.set("Set-Cookie", rewriteCookieDomain(cookie));
      }

      let body = upstreamResponse.body;
      if (body && isTextResponse(headers.get("Content-Type") || "")) {
        body = rewriteOriginReferences(await upstreamResponse.text());
        for (const name of ["Content-Length", "Content-Encoding", "Content-MD5", "ETag"]) headers.delete(name);
      }

      return new Response(body, {status:upstreamResponse.status, statusText:upstreamResponse.statusText, headers});
    } catch (error) {
      return new Response("Krillion proxy upstream request failed. " + (error?.message || "Unknown upstream error."), {
        status:502, headers:{"Content-Type":"text/plain; charset=utf-8", "Cache-Control":"no-store"}
      });
    }
  }
};



