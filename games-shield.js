// Hummingbird games shield, loaded by games.html before games-page.js.
//  1. Loads each game page through its CDN part's /__play/ route, which cleans every
//     game's HTML: repairs broken loader code, removes ad/tracker/SDK tags, injects the
//     no-ads shim, serves blocked jsDelivr genizy / gn-math files from the githack mirror
//     and serves a working Ace Combat 3 entry. The cleaned page keeps a <base> on its own
//     CDN part (cdn-ptN), so assets (JS/CSS/images) are fetched straight from that part.
//  2. Sandboxes cross-origin game frames so an ad redirect cannot navigate the site tab
//     or open pop-up ads.
//  3. Sends cdn-games /cdn-asset/ requests (downloads, ZIP and offline copies) through the
//     same cleaning worker, so saved copies also get the repaired, ad-free HTML.
(function () {
  'use strict';

  var CLEAN_WORKER_ROOT = 'https://cdn-games-html.humming6ird-9.workers.dev';
  var CLEAN_PROXY_ROOT = CLEAN_WORKER_ROOT + '/cdn-asset/';
  var OLD_ASSET_ROOT = 'https://cdn-games.humming6ird-9.workers.dev/cdn-asset/';
  var CDN_GAME_URL_RE = /^https:\/\/cdn-pt(1[0-2]|[1-9])\.humming6ird-9\.workers\.dev\/([^/?#]+)\/([^?#]*)(\?[^#]*)?/i;
  var SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-modals allow-pointer-lock allow-downloads allow-orientation-lock allow-presentation';

  // Loaded straight from their CDN part instead of through /__play/:
  //  * Morrowind needs SharedArrayBuffer / the un-sandboxed isolated page.
  //  * Huge single-file games (over 4 MB of HTML, no ad scripts). The worker passes
  //    HTML that big through untouched anyway, so /__play/ is not needed.
  var DIRECT_GAMES = Object.create(null);
  [
    'Morrowind',
    'Eaglercraft 1.12.2 u3',
    'Eaglercraft 26.2',
    'Eaglercraft 1.8.8 u53',
    'Geometry Dash',
    'Minecraft Beta 1.7.3',
    'Minecraft Alpha 1.2.6',
    'Minecraft Beta 1.3',
    'Alien Shooter',
    'Tank Bat',
    'Awesome Tanks',
    'Royal Towers Medieval TD'
  ].forEach(function (folder) { DIRECT_GAMES[folder] = true; });

  function decodeSegment(value) {
    try { return decodeURIComponent(value); } catch (_) { return value; }
  }

  function rewriteGameUrl(url) {
    var match = CDN_GAME_URL_RE.exec(url);
    if (!match) return url;
    if (DIRECT_GAMES[decodeSegment(match[2])]) return url;
    var query = match[4] || '';
    return 'https://cdn-pt' + Number(match[1]) + '.humming6ird-9.workers.dev/__play/' +
      match[2] + '/' + match[3] + query;
  }

  function isCrossOriginHttpUrl(url) {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return false;
    try { return new URL(url, window.location.href).origin !== window.location.origin; }
    catch (_) { return false; }
  }

  function isMorrowindUrl(url) {
    return /\/Morrowind(?:\/|$|\?)/i.test(url) || /\/Morrowind\//i.test(decodeSegment(url));
  }

  function prepareFrame(frame, rawUrl) {
    var target = rewriteGameUrl(String(rawUrl));
    if (isCrossOriginHttpUrl(target) && !isMorrowindUrl(target)) {
      frame.setAttribute('sandbox', SANDBOX);
    }
    return target;
  }

  function installFrameHooks(win) {
    try {
      var proto = win && win.HTMLIFrameElement && win.HTMLIFrameElement.prototype;
      if (!proto || proto.__hbShieldHooked) return;
      var descriptor = Object.getOwnPropertyDescriptor(proto, 'src');
      if (!descriptor || typeof descriptor.get !== 'function' || typeof descriptor.set !== 'function') return;
      Object.defineProperty(proto, 'src', {
        configurable: true,
        enumerable: descriptor.enumerable,
        get: function () { return descriptor.get.call(this); },
        set: function (value) {
          var next = value;
          try { next = prepareFrame(this, value); } catch (_) {}
          descriptor.set.call(this, next);
        }
      });
      Object.defineProperty(proto, '__hbShieldHooked', { value: true });
    } catch (_) {}
  }

  installFrameHooks(window);

  // "Open in new tab" goes through window.open; rewrite games there too.
  // "Open in about:blank" builds its iframe in the pop-up document, so hook that window.
  var nativeOpen = window.open;
  if (typeof nativeOpen === 'function') {
    window.open = function (url, target, features) {
      var next = url;
      try {
        if (typeof url === 'string' && /^https?:\/\//i.test(url)) next = rewriteGameUrl(url);
      } catch (_) {}
      var popup = nativeOpen.call(window, next === undefined ? url : next, target, features);
      try {
        if (popup && typeof url === 'string' && /^about:blank/i.test(url)) installFrameHooks(popup);
      } catch (_) {}
      return popup;
    };
  }

  // Downloads, ZIP builds and IndexedDB offline copies fetch cdn-asset URLs from
  // games-page.js; send those to the cdn-games-html cleaning worker as well.
  var nativeFetch = window.fetch;
  if (typeof nativeFetch === 'function') {
    window.fetch = function (input, init) {
      try {
        if (typeof input === 'string' && input.indexOf(OLD_ASSET_ROOT) === 0) {
          input = CLEAN_PROXY_ROOT + input.slice(OLD_ASSET_ROOT.length);
        }
      } catch (_) {}
      return nativeFetch.call(this, input, init);
    };
  }
})();
