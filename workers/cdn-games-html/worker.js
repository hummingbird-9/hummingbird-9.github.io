// Hummingbird CDN games HTML worker (deployed as "cdn-games-html").
// Proxies /cdn-asset/ptN/... to the cdn-ptN static asset workers and repairs/cleans HTML:
//  * fixes known broken loader code (response.rrayBuffer -> response.arrayBuffer, EJS_color typo)
//  * hides links to external game portals
//  * removes third-party ad, tracker and portal SDK script, iframe and link tags
//  * injects the site's no-ads shim (hb-no-ads-shim.html): stubs ad SDK globals and blocks
//    ad network URLs so games that call an SDK never show an ad
//  * serves blocked jsDelivr genizy / gn-math paths from the rawcdn.githack.com mirror
//  * loads Deltarune, R.E.P.O and Yume Nikki from their own CDN part (local files)
//  * serves a working Ace Combat 3 entry (PSX, Ace Combat 3 - Electrosphere) in place of the
//    dead stub that used to point at a missing CDN folder
//  * with ?__play=1, adds/absolutizes a <base> so relative files load straight from the
//    cdn-ptN origin (the same origin the game would use without the proxy)
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type, Range, If-Range, If-None-Match",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, ETag, Last-Modified",
  "Access-Control-Max-Age": "86400",
  "Cross-Origin-Resource-Policy": "cross-origin"
};
var CDN_ASSET_PREFIX = "/cdn-asset/";
// HTML bigger than this is streamed untouched (huge single-file games: Eaglercraft, Geometry Dash...).
var MAX_REWRITE_BYTES = 4000000;

var SHIM_URLS = [
  "https://raw.githubusercontent.com/hummingbird-9/hummingbird-9.github.io/main/hb-no-ads-shim.html",
  "https://ghp.hummingbird.rf.gd/hb-no-ads-shim.html",
  "https://cdn.jsdelivr.net/gh/hummingbird-9/hummingbird-9.github.io@main/hb-no-ads-shim.html"
];
var FALLBACK_SHIM = '<script id="hb-no-ads-shim">(function(){window.__hbNoAds=true;})();<\/script>';
var EXTRA_STUB = '<script>(function(){' +
  'window.dataLayer=window.dataLayer||[];' +
  'if(typeof window.gtag!=="function")window.gtag=function(){try{window.dataLayer.push(arguments);}catch(e){}};' +
  'window.adsbygoogle=window.adsbygoogle||[];' +
  'if(typeof window.ga!=="function")window.ga=function(){};' +
  'var noop=function(){};' +
  'if(!window.GameAnalytics){window.GameAnalytics={setEnabledEvent:noop,setEnabledInfoLog:noop,setEnabledVerboseLog:noop,setEnabledErrorReporting:noop,initialize:noop,configureAvailableCustomDimensions01:noop,configureAvailableCustomDimensions02:noop,configureAvailableCustomDimensions03:noop,configureAvailableResourceCurrencies:noop,configureAvailableResourceItemTypes:noop,configureBuild:noop,configureSessionNumber:noop,configureUserId:noop,addBusinessEvent:noop,addResourceEvent:noop,addProgressionEvent:noop,addDesignEvent:noop,addErrorEvent:noop,setCustomDimension01:noop,setCustomDimension02:noop,setCustomDimension03:noop};}' +
  'if(!window.gameanalytics)window.gameanalytics=window.GameAnalytics;' +
  'if(!window.kongregateAPI){window.kongregateAPI={loadAPI:function(cb){try{cb&&cb({getAPI:function(){return {services:{getUsername:function(){return "";},getUserID:function(){return 0;},connect:noop,resizeViewport:noop},stats:{submit:noop,getStats:function(){return {};}},scores:{submit:noop,getScores:function(){return {};}},chat:{connect:noop,joinRoom:noop,sendMessage:noop},sharedContent:{getIP:function(){return "";}}};}})}catch(e){}}};}' +
  '})();<\/script>';

// Hosts/paths whose script, iframe or stylesheet tags are ad, tracker or ad-portal SDK tags.
var AD_URL_RE = /(?:googletagmanager\.com|google-analytics\.com|googlesyndication\.com|doubleclick\.net|googleadservices\.com|amazon-adsystem\.com|adsterra|highperformanceformat\.com|propellerads|popads\.net|popcash\.net|monetag\.com|onclickads|ad-maven\.com|admaven\.com|cpmstar\.com|applovin\.com|unityads\.unity3d\.com|img\.y8\.com|cloudflareinsights\.com|getclicky\.com|imasdk\.googleapis\.com|yandex-sdk|sdk\.games\.yandex|poki-sdk|poki2\.js|poki3\.js|pk-sdk|game-cdn\.poki\.com|poki\.com\/scripts|poki-gdn|gamemonetize|gamedistribution|gdsdk|gamedock-sdk|gamepix\.com|gameanalytics\.js|st39\/sdk|ima3\.js)/i;
var PROMO_LINK_RE = /sites\.google\.com|classroom6x|ubg98\.github\.io|ubg44\.github\.io|(?:^|\.)y8\.com/i;
var LOCAL_BASE_GAMES = { "Deltarune": true, "R.E.P.O": true, "Yume Nikki": true };
var VIRTUAL_GAME_ACE = "Ace Combat 3";

function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

function insertAfterHeadStart(html, snippet) {
  if (/<head\b[^>]*>/i.test(html)) {
    return html.replace(/<head\b[^>]*>/i, function (m) { return m + snippet; });
  }
  if (/<html\b[^>]*>/i.test(html)) {
    return html.replace(/<html\b[^>]*>/i, function (m) { return m + snippet; });
  }
  return snippet + html;
}

// Keep <meta charset> inside the first 1024 bytes: insert the shim after it when it is near the top.
function insertCleanSnippet(html, snippet) {
  var head = html.slice(0, 2000);
  var m = /<meta\b[^>]{0,400}\bcharset\s*=[^>]{0,100}>/i.exec(head);
  if (m) {
    var end = m.index + m[0].length;
    return html.slice(0, end) + snippet + html.slice(end);
  }
  return insertAfterHeadStart(html, snippet);
}

function decodeFolder(encodedRelativePath) {
  var s = encodedRelativePath.replace(/^\/+/, "");
  var slash = s.indexOf("/");
  var seg = slash < 0 ? s : s.slice(0, slash);
  try { return decodeURIComponent(seg); } catch (error) { return seg; }
}

function resolveBaseHref(html, origin, encodedRelativePath) {
  var docUrl = origin + encodedRelativePath;
  var baseMatch = /<base\b[^>]*>/i.exec(html);
  if (!baseMatch) {
    var slash = encodedRelativePath.lastIndexOf("/");
    var dirPath = slash >= 0 ? encodedRelativePath.slice(0, slash + 1) : "/";
    return insertAfterHeadStart(html, '<base href="' + origin + dirPath + '">');
  }
  var tag = baseMatch[0];
  var hrefMatch = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag);
  if (!hrefMatch) return html;
  var href = hrefMatch[1] != null ? hrefMatch[1] : hrefMatch[2] != null ? hrefMatch[2] : hrefMatch[3];
  var resolved = "";
  if (/^\/\//.test(href)) resolved = "https:" + href;
  else if (/^[a-z][a-z0-9+.-]*:/i.test(href) || /^[#?]/.test(href)) return html;
  else if (href.charAt(0) === "/") resolved = origin + href;
  else {
    try {
      resolved = new URL(href, docUrl).href;
    } catch (error) {
      return html;
    }
  }
  if (!resolved || resolved === href) return html;
  var newTag = tag.replace(/(\bhref\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i, function (m, prefix) {
    return prefix + '"' + resolved.replace(/"/g, "&quot;") + '"';
  });
  return html.slice(0, baseMatch.index) + newTag + html.slice(baseMatch.index + tag.length);
}

function setBaseHref(html, origin, encodedRelativePath, newHref) {
  var baseMatch = /<base\b[^>]*>/i.exec(html);
  if (baseMatch) {
    var tag = baseMatch[0];
    var newTag = tag.replace(/(\bhref\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i, function (m, prefix) {
      return prefix + '"' + newHref + '"';
    });
    if (newTag === tag && /\bhref/i.test(tag)) return html;
    return html.slice(0, baseMatch.index) + newTag + html.slice(baseMatch.index + tag.length);
  }
  var slash = encodedRelativePath.lastIndexOf("/");
  var dirPath = slash >= 0 ? encodedRelativePath.slice(0, slash + 1) : "/";
  return insertAfterHeadStart(html, '<base href="' + origin + dirPath + '">');
}

// jsDelivr blocks the genizy and gn-math users (HTTP 403 "User ... is blocked").
// rawcdn.githack.com serves the same GitHub repos and files, so point those URLs there.
function mapBlockedJsdelivr(html) {
  return html.replace(/(?:https?:)?\/\/cdn\.jsdelivr\.net\/gh\/(genizy|gn-math)\/([^"'()\s<>\\?#]+)/gi, function (m, owner, rest) {
    var slash = rest.indexOf("/");
    if (slash < 0) return m;
    var repoRef = rest.slice(0, slash);
    var tail = rest.slice(slash);
    var at = repoRef.indexOf("@");
    if (at >= 0) repoRef = repoRef.slice(0, at) + "/" + repoRef.slice(at + 1);
    else repoRef = repoRef + "/main";
    return "https://rawcdn.githack.com/" + owner + "/" + repoRef + tail;
  });
}

// Bounded attribute scans: long inline scripts with "<script" text cannot cause regex blowups.
function stripAdTags(html) {
  var changed = false;
  var MARK = "\u0001HBREMOVE\u0001";
  html = html.replace(/<script\b[^>]{0,3000}\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]{0,3000}>/gi, function (tag, a, b, c) {
    var src = a || b || c || "";
    if (!AD_URL_RE.test(src)) return tag;
    changed = true;
    return MARK;
  });
  html = html.replace(/<iframe\b[^>]{0,3000}\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]{0,3000}>/gi, function (tag, a, b, c) {
    var src = a || b || c || "";
    if (!AD_URL_RE.test(src)) return tag;
    changed = true;
    return MARK;
  });
  html = html.replace(new RegExp(MARK + "\\s*<\\/(?:script|iframe)\\s*>", "gi"), "");
  html = html.replace(new RegExp(MARK, "g"), "");
  html = html.replace(/<link\b[^>]{0,3000}\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]{0,3000}>/gi, function (tag, a, b, c) {
    var href = a || b || c || "";
    return AD_URL_RE.test(href) ? "" : tag;
  });
  // AdSense ad slots.
  var beforeIns = html;
  html = html.replace(/<ins\b[^>]{0,2000}\bclass\s*=\s*(?:"[^"]*\badsbygoogle\b[^"]*"|'[^']*\badsbygoogle\b[^']*')[^>]{0,2000}>[\s\S]{0,8000}?<\/ins\s*>/gi, "");
  if (html !== beforeIns) changed = true;
  // Promo / "more games" links to external portals.
  html = html.replace(/<a\b[^>]{0,2000}\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]{0,2000}>/gi, function (tag, a, b, c) {
    return PROMO_LINK_RE.test(a || b || c || "") ? "<a hidden" : tag;
  });
  return { html: html, changed: changed };
}

function rewriteGameHtml(html, origin, encodedRelativePath, injectBase, shim) {
  var out = mapBlockedJsdelivr(html);
  var changed = out !== html;

  // Known broken loader code (e.g. Ace Attorney Investigations - Miles Edgeworth).
  var fixed = out.replace(/\.rrayBuffer\s*\(/g, ".arrayBuffer(");
  fixed = fixed.replace(/EJS_color\s*=\s*"#0064ff";a(\s*(?:\r?\n|$))/, 'EJS_color = "#0064ff";$1');
  if (fixed !== out) {
    out = fixed;
    changed = true;
  }

  var stripped = stripAdTags(out);
  out = stripped.html;

  var folder = decodeFolder(encodedRelativePath);
  if (LOCAL_BASE_GAMES[folder] === true) {
    // These games' files all exist in their own CDN part, so load them from there.
    var slash = encodedRelativePath.lastIndexOf("/");
    var dirPath = slash >= 0 ? encodedRelativePath.slice(0, slash + 1) : "/";
    out = setBaseHref(out, origin, encodedRelativePath, origin + dirPath);
    changed = true;
  }

  // No-ads shim (also guards games that load their ad SDK from bundled JavaScript).
  var snippet = (out.indexOf("hb-no-ads-shim") < 0 ? shim : "") + EXTRA_STUB;
  out = insertCleanSnippet(out, snippet);
  changed = true;

  if (injectBase) out = resolveBaseHref(out, origin, encodedRelativePath);
  return out;
}

// Working Ace Combat 3: Electrosphere (PSX) entry. The catalog's CDN part only has a redirect
// stub whose target folder does not exist; the game's split CHD is still online in the
// bubbls/ugss repo and the emulator files in genizy/emu (both read through working mirrors).
function aceCombatHtml() {
  return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Ace Combat 3 - Electrosphere</title>' +
    '<style>html,body{margin:0;padding:0;width:100%;height:100%;background:#121212;color:#fff;font-family:Arial,sans-serif;overflow:hidden}#game{width:100%;height:100%}#loading{position:fixed;left:0;right:0;bottom:14px;text-align:center;font-size:15px;color:#ddd;pointer-events:none}</style>' +
    '</head><body><div id="game"></div><div id="loading">Loading Ace Combat 3: 0/22</div>' +
    '<script>\n' +
    '(function(){\n' +
    'var BASE="https://cdn.jsdelivr.net/gh/bubbls/ugss@6ae566604fe7593c3cd8e4fbb5b595b284b0537d/ace%20combat%203/Ace%20Combat%203%20-%20Electrosphere%20(USA).chd";\n' +
    'var parts=[],buffers=[],loaded=0;\n' +
    'for(var i=1;i<=22;i++)parts.push(BASE+".part"+(i<10?"0":"")+i);\n' +
    'var label=document.getElementById("loading");\n' +
    'function next(){\n' +
    '  label.textContent="Loading Ace Combat 3: "+loaded+"/"+parts.length;\n' +
    '  if(loaded<parts.length){\n' +
    '    fetch(parts[loaded]).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.arrayBuffer();}).then(function(b){buffers.push(b);loaded++;next();}).catch(function(e){label.textContent="Could not load the Ace Combat 3 game files ("+e.message+").";});\n' +
    '    return;\n' +
    '  }\n' +
    '  var gameUrl=URL.createObjectURL(new Blob(buffers));\n' +
    '  label.remove();\n' +
    '  EJS_player="#game";\n' +
    '  EJS_core="psx";\n' +
    '  EJS_gameName="Ace Combat 3 - Electrosphere (USA)";\n' +
    '  EJS_color="#0064ff";\n' +
    '  EJS_startOnLoaded=true;\n' +
    '  EJS_pathtodata="https://rawcdn.githack.com/genizy/emu/master/";\n' +
    '  EJS_gameUrl=gameUrl;\n' +
    '  EJS_biosUrl="https://cdn.jsdelivr.net/gh/Abdess/retroarch_system@5f96368f6dbad5851cdb16a5041fefec4bdcd305/Sony%20-%20PlayStation/scph5501.bin";\n' +
    '  var s=document.createElement("script");\n' +
    '  s.src="https://rawcdn.githack.com/genizy/emu/master/loader.js";\n' +
    '  document.body.appendChild(s);\n' +
    '}\n' +
    'next();\n' +
    '})();\n' +
    '<\/script></body></html>';
}

var shimPromise = null;
async function loadShim() {
  if (!shimPromise) {
    shimPromise = (async function () {
      for (var i = 0; i < SHIM_URLS.length; i++) {
        try {
          var response = await fetch(SHIM_URLS[i], { headers: { "Accept": "text/plain,*/*" } });
          if (response && response.ok) {
            var text = await response.text();
            if (text && text.length > 4000 && text.indexOf("hb-no-ads-shim") >= 0) return text;
          }
        } catch (error) {}
      }
      return FALLBACK_SHIM;
    })();
  }
  return shimPromise;
}

async function serveCdnAsset(request, url) {
  const rest = url.pathname.slice(CDN_ASSET_PREFIX.length);
  const slash = rest.indexOf("/");
  const partName = slash < 0 ? rest : rest.slice(0, slash);
  const match = /^pt(1[0-2]|[1-9])$/i.exec(partName);
  if (slash < 0 || !match) {
    return jsonResponse({ error: "Use /cdn-asset/pt1/... through /cdn-asset/pt12/... to fetch CDN assets." }, 404);
  }
  const relativePath = rest.slice(slash);
  if (!relativePath || relativePath === "/") {
    return jsonResponse({ error: "Missing asset path." }, 400);
  }
  const origin = "https://cdn-pt" + Number(match[1]) + ".humming6ird-9.workers.dev";
  const folder = decodeFolder(relativePath);
  const isAceCombat = folder === VIRTUAL_GAME_ACE && /\.html?$/i.test(relativePath);

  let upstream;
  if (isAceCombat) {
    upstream = new Response(aceCombatHtml(), { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
  } else {
    const upstreamParams = new URLSearchParams(url.search);
    upstreamParams.delete("__play");
    const upstreamQuery = upstreamParams.toString();
    const upstreamUrl = origin + relativePath + (upstreamQuery ? "?" + upstreamQuery : "");
    const upstreamHeaders = new Headers();
    for (const name of ["range", "if-range", "if-none-match", "accept"]) {
      const value = request.headers.get(name);
      if (value) upstreamHeaders.set(name, value);
    }
    upstreamHeaders.set("Accept-Encoding", "identity");
    try {
      upstream = await fetch(upstreamUrl, {
        method: request.method,
        headers: upstreamHeaders,
        redirect: "follow"
      });
    } catch (error) {
      return jsonResponse({ error: "The CDN part could not be reached." }, 502);
    }
  }

  const headers = new Headers();
  for (const name of ["content-type", "accept-ranges", "etag", "last-modified", "cache-control"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (!headers.has("cache-control")) headers.set("cache-control", "public, max-age=300");
  for (const [name, value] of Object.entries(CORS)) headers.set(name, value);

  const contentType = (upstream.headers.get("content-type") || "").toLowerCase();
  const isHtml = /\.html?$/i.test(relativePath) || contentType.indexOf("text/html") >= 0;
  const declaredLength = Number(upstream.headers.get("content-length") || "");
  const tooBig = Number.isFinite(declaredLength) && declaredLength > MAX_REWRITE_BYTES;
  const canRewrite = request.method === "GET" && upstream.status === 200 && !request.headers.get("range") && isHtml && !tooBig;
  if (canRewrite) {
    try {
      const original = await upstream.text();
      const shim = await loadShim();
      const rewritten = rewriteGameHtml(original, origin, relativePath, url.searchParams.get("__play") === "1", shim);
      headers.delete("etag");
      headers.delete("last-modified");
      headers.set("content-length", String(new TextEncoder().encode(rewritten).byteLength));
      return new Response(rewritten, { status: 200, statusText: upstream.statusText, headers });
    } catch (error) {
      return jsonResponse({ error: "Could not rewrite the game HTML." }, 502);
    }
  }

  if (!upstream.headers.get("content-encoding")) {
    for (const name of ["content-length", "content-range"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
  }
  const body = request.method === "HEAD" ? null : upstream.body;
  return new Response(body, { status: upstream.status, statusText: upstream.statusText, headers });
}

var worker_default = {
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
    return jsonResponse({ service: "cdn-games-html", use: "/cdn-asset/pt1/... through /cdn-asset/pt12/..." }, 200);
  }
};
export {
  worker_default as default
};
