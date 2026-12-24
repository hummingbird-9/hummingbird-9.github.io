(() => {
    'use strict';

    const CATALOG_URLS = Object.freeze([
      'https://raw.githubusercontent.com/hummingbird-9/games/main/.cdn/catalog.json',
      'https://cdn.humming6ird-9.workers.dev/.cdn/catalog.json'
    ]);
    const LEGACY_GAME_FILES_ROOT = 'https://cdn.humming6ird-9.workers.dev/';
    const CDN_PART_ROOTS = Object.freeze(Array.from({ length: 12 }, (_, index) =>
      'https://cdn-pt' + (index + 1) + '.humming6ird-9.workers.dev/'
    ));
    const CATALOG_CACHE_KEY = 'hummingbird-games-catalog-v10-cdn';
    const LAUNCH_CACHE_PREFIX = 'hummingbird-gameproxy-launch-v1:';
    const WORKER_SCRIPT = '/proxy/HummingEngine/sw-v2-runtime.js';
    const WORKER_SCOPE = '/proxy/HummingEngine/v2/';
    const PROXY_PREFIX = '/proxy/HummingEngine/v2/p/';
    const DEFAULT_WISP_URL = 'wss://anura.pro/';

    const host = document.getElementById('gameFrameHost');
    const nameEl = document.getElementById('gameName');
    const statusEl = document.getElementById('status');
    const loadingEl = document.getElementById('loading');
    const errorEl = document.getElementById('error');
    const retryButton = document.getElementById('retry');
    let controller = null;
    let proxyFrame = null;
    let launch = null;
    let busy = false;

    function readQuery() {
      const raw = location.search.replace(/^\?/, '');
      const first = raw.split('&')[0] || '';
      let folder = '';
      try { folder = decodeURIComponent(first.replace(/\+/g, ' ')); }
      catch (_) { folder = first.replace(/\+/g, ' '); }

      const params = new URLSearchParams(location.search);
      if (params.has('game')) folder = params.get('game') || folder;
      return {
        folder: String(folder || '').trim(),
        file: String(params.get('file') || 'index.html').trim() || 'index.html'
      };
    }

    function readSavedLaunch(folder) {
      try {
        const raw = localStorage.getItem(LAUNCH_CACHE_PREFIX + folder);
        const data = raw ? JSON.parse(raw) : null;
        if (data && data.folder === folder && typeof data.root === 'string') return data;
      } catch (_) {}
      return null;
    }

    function readCachedGame(folder) {
      try {
        const cached = JSON.parse(localStorage.getItem(CATALOG_CACHE_KEY) || 'null');
        if (!Array.isArray(cached?.games)) return null;
        return cached.games.find(game => game && game.folder === folder) || null;
      } catch (_) {
        return null;
      }
    }

    function assetRoot(game) {
      const rawPart = game && (game.cdnPart ?? game.cdn_part);
      const part = Number(String(rawPart == null ? '' : rawPart).replace(/^pt/i, ''));
      return Number.isInteger(part) && part >= 1 && part <= CDN_PART_ROOTS.length
        ? CDN_PART_ROOTS[part - 1]
        : LEGACY_GAME_FILES_ROOT;
    }

    function encodePath(path) {
      return String(path).split('/').map(part => encodeURIComponent(part)).join('/');
    }

    function showError(message) {
      errorEl.textContent = message;
      errorEl.classList.add('visible');
      retryButton.classList.add('visible');
      statusEl.textContent = 'The game could not be opened through the proxy.';
      document.getElementById('spinner').style.display = 'none';
    }

    function hideLoading() {
      loadingEl.classList.add('hidden');
      setTimeout(() => { loadingEl.style.display = 'none'; }, 240);
    }

    function loadScript(src) {
      return new Promise((resolve, reject) => {
        const existing = [...document.scripts].find(script => script.src === new URL(src, location.origin).href);
        if (existing) {
          if (existing.dataset.loaded === 'true') { resolve(); return; }
          existing.addEventListener('load', resolve, { once:true });
          existing.addEventListener('error', () => reject(new Error('Could not load ' + src)), { once:true });
          return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = false;
        script.onload = () => { script.dataset.loaded = 'true'; resolve(); };
        script.onerror = () => reject(new Error('Could not load the Scramjet runtime: ' + src));
        document.head.appendChild(script);
      });
    }

    function waitForWorker(registration, timeout = 18000) {
      return new Promise((resolve, reject) => {
        if (registration.active?.state === 'activated') { resolve(registration.active); return; }
        let settled = false;
        const finish = (error, worker) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          registration.removeEventListener('updatefound', inspect);
          if (error) reject(error); else resolve(worker);
        };
        const inspect = () => {
          const worker = registration.active || registration.waiting || registration.installing;
          if (!worker) return;
          if (worker.state === 'activated') { finish(null, worker); return; }
          if (worker.state === 'redundant') { finish(new Error('Scramjet service worker became redundant. Reload this page and try again.')); return; }
          worker.addEventListener('statechange', inspect, { once:true });
        };
        const timer = setTimeout(() => finish(new Error('Scramjet service worker did not activate.')), timeout);
        registration.addEventListener('updatefound', inspect);
        inspect();
      });
    }

    function probeWispRelay(url, timeout = 3500) {
      return new Promise(resolve => {
        let settled = false;
        let socket;
        const started = performance.now();
        const finish = result => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          try { socket?.close(); } catch (_) {}
          resolve(result);
        };
        const timer = setTimeout(() => finish(null), timeout);
        try {
          socket = new WebSocket(url);
          socket.addEventListener('open', () => finish({
            url,
            latencyMs:Math.round((performance.now() - started) * 10) / 10
          }), { once:true });
          socket.addEventListener('error', () => finish(null), { once:true });
          socket.addEventListener('close', () => finish(null), { once:true });
        } catch (_) {
          finish(null);
        }
      });
    }

    async function selectWispRelay() {
      let configured = '';
      try {
        const response = await fetch('/proxy/HummingEngine/static/wisp.txt', { cache:'no-store' });
        if (response.ok) {
          const match = (await response.text()).match(/WISP URL:\s*(\S+)/i);
          if (match && /^wss:\/\//i.test(match[1])) configured = match[1];
        }
      } catch (_) {}

      // Match HummingProxy: probe its public relays and configured endpoint together.
      // Anura is first, so it wins ties; Mercury is selected when it responds faster.
      const candidates = [...new Set([
        'wss://anura.pro/',
        'wss://wisp.mercurywork.shop/',
        configured
      ].filter(Boolean))];
      statusEl.textContent = 'Checking proxy relay speeds…';
      const measurements = await Promise.all(candidates.map(probeWispRelay));
      const available = measurements.filter(Boolean).sort((a, b) => a.latencyMs - b.latencyMs);
      if (available.length) {
        const selected = available[0].url;
        console.info('Game proxy WISP relay selected:', selected, measurements);
        return selected;
      }

      console.warn('Game proxy WISP relay checks were inconclusive; trying Anura as the preferred default.');
      return DEFAULT_WISP_URL;
    }

    async function resolveGame() {
      const request = readQuery();
      if (!request.folder) throw new Error('No game name was provided. Open a game using its game-library link.');
      nameEl.textContent = request.folder;
      launch = readSavedLaunch(request.folder);

      if (!launch) {
        const cachedGame = readCachedGame(request.folder);
        if (cachedGame) {
          launch = {
            folder: cachedGame.folder,
            title: cachedGame.title || cachedGame.folder,
            root: assetRoot(cachedGame)
          };
        }
      }

      if (!launch) {
        statusEl.textContent = 'Looking up the game entry…';
        let data = null;
        let lastCatalogError = null;
        for (const catalogUrl of CATALOG_URLS) {
          try {
            const response = await fetch(catalogUrl, { headers:{ Accept:'application/json' }, cache:'no-store' });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            const parsed = await response.json();
            if (!Array.isArray(parsed?.games)) throw new Error('The catalog did not contain a valid game list.');
            data = parsed;
            break;
          } catch (error) {
            lastCatalogError = error;
          }
        }
        if (!data) {
          throw new Error('The cached game address is unavailable and the game catalog could not be loaded (' + (lastCatalogError?.message || 'unknown error') + '). Open the game library once while the catalog is reachable, then retry.');
        }
        const game = data.games.find(item => item && item.folder === request.folder);
        if (!game) throw new Error('The game "' + request.folder + '" was not found in the game catalog.');
        launch = {
          folder: game.folder,
          title: game.title || game.folder,
          root: assetRoot(game)
        };
      }

      launch.file = request.file;
      nameEl.textContent = launch.title || launch.folder;
      document.title = (launch.title || launch.folder) + ' | Game Proxy';
      const target = new URL(encodePath(launch.folder + '/' + launch.file), launch.root).href;
      return target;
    }

    async function initializeProxy(target) {
      if (busy) return;
      busy = true;
      try {
        statusEl.textContent = 'Loading the proxy runtime…';
        await Promise.all([
          loadScript('/proxy/scramjet-runtime/v2/scramjet.js?v=20261206-gameproxy-v1'),
          loadScript('/proxy/scramjet-runtime/v2/controller/controller.api.js?v=20261206-gameproxy-v1'),
          loadScript('/proxy/scramjet-runtime/v2/utils/scramjet-utils.js?v=20261206-gameproxy-v1')
        ]);
        if (!window.$scramjetController?.Controller) throw new Error('Scramjet controller did not initialize.');

        statusEl.textContent = 'Registering the proxy service worker…';
        const registration = await navigator.serviceWorker.register(
          WORKER_SCRIPT + '?v=20261203-route-revive-v1',
          { scope:WORKER_SCOPE, updateViaCache:'none' }
        );
        const activatedWorker = await waitForWorker(registration);

        const wispUrl = await selectWispRelay();
        statusEl.textContent = 'Connecting to proxy...';
        const { default: Transport } = await import('/proxy/scramjet-runtime/v2/epoxy/index.mjs?v=20261206-gameproxy-v1');
        const transport = new Transport({ wisp:wispUrl });
        controller = new window.$scramjetController.Controller({
          serviceworker:activatedWorker,
          transport,
          config:{
            prefix:PROXY_PREFIX,
            scramjetPath:'/proxy/scramjet-runtime/v2/scramjet.js',
            wasmPath:'/proxy/scramjet-runtime/v2/scramjet.wasm',
            injectPath:'/proxy/scramjet-runtime/v2/controller/controller.inject.js'
          },
          scramjetConfig:{ files:{ wasm:'/proxy/scramjet-runtime/v2/scramjet.wasm' } }
        });
        await controller.wait();

        const keepAlive = () => {
          try {
            if (registration.active?.state === 'activated') registration.active.postMessage('keepalive');
          } catch (_) {}
        };
        keepAlive();
        setInterval(keepAlive, 8000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAlive(); });
        window.addEventListener('pageshow', keepAlive);
        window.addEventListener('focus', keepAlive);

        statusEl.textContent = 'Opening through proxy…';
        const plugins = [];
        const ManagedPlugin = window.$scramjetUtils?.ManagedPlugin;
        if (typeof ManagedPlugin === 'function') {
          class GameProxyRevealPlugin extends ManagedPlugin {
            constructor() { super('hummingbird-gameproxy-first-document', []); }
            install(frame) {
              super.install(frame);
              this.tap(frame.hooks.init.post, context => {
                if (context.isTopLevel) hideLoading();
              });
            }
          }
          plugins.push(new GameProxyRevealPlugin());
        }
        const raw = controller.createFrame(undefined, { plugins });
        proxyFrame = raw.element;
        proxyFrame.id = 'gameProxyContent';
        proxyFrame.title = launch.title || launch.folder;
        proxyFrame.setAttribute('allow', 'autoplay; fullscreen; gamepad; hid; clipboard-read; clipboard-write');
        proxyFrame.setAttribute('allowfullscreen', '');
        if (!plugins.length) proxyFrame.addEventListener('load', hideLoading, { once:true });
        host.replaceChildren(proxyFrame);
        await raw.go(target);
        setTimeout(() => {
          if (!loadingEl.classList.contains('hidden')) {
            statusEl.textContent = 'Still waiting for the game response. The game will appear when Anura sends it.';
          }
        }, 10000);
      } finally {
        busy = false;
      }
    }

    async function start() {
      errorEl.classList.remove('visible');
      retryButton.classList.remove('visible');
      document.getElementById('spinner').style.display = '';
      loadingEl.style.display = 'flex';
      loadingEl.classList.remove('hidden');
      try {
        const target = await resolveGame();
        await initializeProxy(target);
      } catch (error) {
        console.error('Game proxy startup failed:', error);
        showError(error.message || String(error));
      }
    }

    retryButton.addEventListener('click', () => {
      controller = null;
      proxyFrame = null;
      host.replaceChildren();
      void start();
    });

    void start();
  })();
