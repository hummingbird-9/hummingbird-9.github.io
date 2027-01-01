'use strict';

/*
 * The static build's loading screen: the page preloads the wasm engine (or the
 * whole archive with ?preload=all) into Cache Storage before it starts the game
 * worker.  A service worker (sw.js) serves those chunks to the game's
 * synchronous file reads; the rest of the game data streams and is cached as
 * it is used.
 *
 * This script is injected before index.html's main script.  It creates the
 * overlay and sets window.startAfterPreload; the main script calls that instead
 * of start() when it is present.
 */
(function () {
    const BUILD = '2026-12-06-fps-61-mxs1fv4n';
    // The game archive's chunk layout did not change; keep the existing 1 MiB cache and
    // version only the rebuilt wasm chunks (they live at the end of the archive).
    const CACHE = 'webandreas-2026-12-05-fps-43';
    const SW_VERSION = BUILD + '-r2';
    const PRELOAD = new URLSearchParams(location.search).get('preload') || 'core';
    const CONCURRENCY = 6;
    const OPFS_ARCHIVE = 'webandreas-archive.bin';
    const OPFS_META = 'webandreas-archive.json';

    let overlay, status, bar, count, bytesText, errorBox;
    let preloading = false;
    let preloaded = false;
    let opfsPrepared = false;
    let cancelled = false;
    let startupManifest = null;
    let startupChunkSize = 0;
    const overlayShown = Date.now();

    const style = document.createElement('style');
    style.textContent = `
@font-face {
    font-family: 'Pricedown';
    src: url('pricedown.ttf') format('truetype');
    font-display: block;
}
#webandreas-loading {
    position: fixed; inset: 0; z-index: 100000;
    display: none; align-items: center; justify-content: center;
    background: #000; color: #fff;
    font-family: 'Pricedown', 'Arial Black', Impact, sans-serif;
    -webkit-font-smoothing: antialiased;
}
#webandreas-loading.wa-show { display: flex; }
#webandreas-loading .wa-card { width: min(620px, calc(100vw - 48px)); text-align: center; }
#webandreas-loading .wa-logo img {
    display: block; width: min(360px, 72vw); height: auto; margin: 0 auto;
}
#webandreas-loading .wa-sub {
    margin-top: 18px; font-size: 22px; letter-spacing: 0.18em;
    text-transform: uppercase; color: #fff;
}
#webandreas-loading .wa-status {
    margin-top: 52px; font-size: 28px; letter-spacing: 0.03em;
    text-transform: uppercase; color: #fff;
}
#webandreas-loading .wa-track { margin-top: 16px; height: 8px; background: #1a1a1a; }
#webandreas-loading .wa-bar {
    height: 100%; width: 0%; background: #e6a23c;
    transition: width 120ms linear;
}
#webandreas-loading .wa-meta {
    display: flex; justify-content: space-between; gap: 16px;
    margin-top: 10px; font-size: 17px; color: #8a8a8a;
    font-variant-numeric: tabular-nums;
}
#webandreas-loading .wa-error {
    display: none; margin-top: 20px; color: #ff8a7a;
    font-size: 17px; line-height: 1.4; text-align: center; white-space: pre-wrap;
}
#webandreas-loading .wa-buttons { display: none; gap: 12px; justify-content: center; margin-top: 18px; }
#webandreas-loading button {
    font-family: 'Pricedown', 'Arial Black', Impact, sans-serif;
    text-transform: uppercase; background: #000; color: #fff;
    border: 1px solid #444; padding: 6px 18px; font-size: 18px; cursor: pointer;
}
#webandreas-loading button:hover { border-color: #e6a23c; color: #e6a23c; }
#webandreas-loading button.wa-primary { border-color: #e6a23c; color: #e6a23c; }
`;
    document.head.appendChild(style);

    overlay = document.createElement('div');
    overlay.id = 'webandreas-loading';
    overlay.innerHTML = `
<div class="wa-card">
    <div class="wa-logo"><img src="webandreas.png" alt="webandreas"></div>
    <div class="wa-sub">GTA: San Andreas</div>
    <div class="wa-status">Preparing the game...</div>
    <div class="wa-track"><div class="wa-bar"></div></div>
    <div class="wa-meta"><span class="wa-count">0 / 0 chunks</span><span class="wa-bytes">0.0 / 0.0 GB</span></div>
    <div class="wa-error"></div>
    <div class="wa-buttons">
        <button type="button" class="wa-retry wa-primary">Retry</button>
        <button type="button" class="wa-continue">Continue anyway</button>
    </div>
</div>`;
    document.body.appendChild(overlay);

    status = overlay.querySelector('.wa-status');
    bar = overlay.querySelector('.wa-bar');
    count = overlay.querySelector('.wa-count');
    bytesText = overlay.querySelector('.wa-bytes');
    errorBox = overlay.querySelector('.wa-error');
    // No logo movie: the real game's own eax/nvidia/title/loadsc splashes are shown as soon as the worker boots.
    overlay.querySelector('.wa-retry').addEventListener('click', () => {
        errorBox.style.display = 'none';
        overlay.querySelector('.wa-buttons').style.display = 'none';
        window.startAfterPreload();
    });
    overlay.querySelector('.wa-continue').addEventListener('click', () => {
        cancelled = true;
        hide();
        if (window.start)
            window.start();
    });

    function hide()
    {
        if (overlay && overlay.parentNode)
            overlay.parentNode.removeChild(overlay);
        overlay = null;
    }
    // the page hides the loader when the game's first frame arrives (index.html's report), not before the worker has
    // even booted: the startup splashes are inside that first frame
    window.hideLoading = hide;

    function update(done, total, bytes, totalBytes)
    {
        if (!overlay)
            return;
        const percent = total > 0 ? Math.min(100, done * 100 / total) : 0;
        bar.style.width = percent.toFixed(2) + '%';
        count.textContent = done + ' / ' + total + ' chunks';
        bytesText.textContent = (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' / ' +
                                (totalBytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    }

    function fail(error)
    {
        console.error('webandreas loading:', error);
        cancelled = true;
        preloading = false;
        if (!overlay)
            return;
        status.textContent = 'Could not load all the game files.';
        bar.style.width = '0%';
        errorBox.textContent = (error && (error.stack || error.message)) || String(error);
        errorBox.style.display = 'block';
        overlay.querySelector('.wa-buttons').style.display = 'flex';
    }

    async function registerWorker()
    {
        if (!('serviceWorker' in navigator))
            throw new Error('This browser has no service worker support; use a current Chrome, Edge or Firefox over HTTPS (or localhost).');
        const registration = await navigator.serviceWorker.register('sw.js?v=' + encodeURIComponent(SW_VERSION));
        await Promise.race([
            navigator.serviceWorker.ready,
            new Promise((resolve, reject) => setTimeout(
                () => reject(new Error('the service worker did not activate within 15 seconds')), 15000)),
        ]);

        // an older build's worker may still be active and may still hold its
        // old manifest and chunk cache; wait for this build's worker to take over
        const pending = registration.installing || registration.waiting;
        if (pending && pending.state !== 'activated' && pending.state !== 'redundant') {
            await new Promise((resolve) => {
                const timer = setTimeout(resolve, 5000);
                const check = () => {
                    if (pending.state === 'activated' || pending.state === 'redundant') {
                        clearTimeout(timer);
                        pending.removeEventListener('statechange', check);
                        resolve();
                    }
                };
                pending.addEventListener('statechange', check);
                check();
            });
        }
        for (let i = 0; i < 60; i++) {
            const controller = navigator.serviceWorker.controller;
            if (controller && controller.scriptURL.indexOf('?v=' + encodeURIComponent(SW_VERSION)) >= 0)
                return;
            await new Promise((resolve) => setTimeout(resolve, 50));
        }
        if (!location.search.includes('swreload=1')) {
            const url = new URL(location.href);
            url.searchParams.set('swreload', '1');
            location.replace(url.href);
            await new Promise(() => {});
        }
    }

    async function preload()
    {
        if (preloaded)
            return;
        if (preloading)
            return;
        preloading = true;
        cancelled = false;
        status.textContent = 'Preparing the game...';
        errorBox.style.display = 'none';
        overlay.querySelector('.wa-buttons').style.display = 'none';
        update(0, 0, 0, 0);

        if (navigator.storage && navigator.storage.persist) {
            try { await navigator.storage.persist(); } catch (error) {}
        }

        await registerWorker();

        const manifestUrl = new URL('manifest.json', location.href);
        manifestUrl.searchParams.set('fresh', String(Date.now()));
        const manifestResponse = await fetch(manifestUrl, {cache: 'no-store'});
        if (!manifestResponse.ok)
            throw new Error('manifest.json: HTTP ' + manifestResponse.status);
        const manifest = await manifestResponse.json();
        const chunkSize = manifest.chunkSize;
        startupManifest = manifest;
        startupChunkSize = chunkSize;
        let maxEnd = 0;
        for (let i = 0; i < manifest.files.length; i++) {
            const entry = manifest.files[i];
            const end = entry[1] + entry[2];
            if (end > maxEnd)
                maxEnd = end;
        }
        window.__webandreasChunkTotal = Math.ceil(maxEnd / chunkSize);
        const wasmEntry = manifest.files.find((entry) => entry[0] === '__gta_sa.wasm__');
        if (!wasmEntry)
            throw new Error('manifest.json has no __gta_sa.wasm__ entry');
        const wasmFirstChunk = Math.floor(wasmEntry[1] / chunkSize);
        const wasmLastChunk = Math.floor((wasmEntry[1] + wasmEntry[2] - 1) / chunkSize);
        const allChunks = Math.ceil(maxEnd / chunkSize);
        const indices = [];
        if (PRELOAD === 'all') {
            for (let i = 0; i < allChunks; i++)
                indices.push(i);
        } else {
            // Startup only needs the engine and the splash/loading texture. The 48 MB core-IMG preload and the small
            // model/data sweep used to run before the worker even existed; chunkfs.js now streams those while the
            // game's own eax/nvidia/title/loadsc splashes are on screen.
            const set = new Set();
            function addRange(offset, size) {
                const first = Math.floor(offset / chunkSize);
                const last = Math.floor((offset + size - 1) / chunkSize);
                for (let i = first; i <= last; i++)
                    set.add(i);
            }
            addRange(wasmEntry[1], wasmEntry[2]);
            for (const entry of manifest.files) {
                const path = entry[0].toLowerCase();
                if ((path.indexOf('loadsc') >= 0 || path.indexOf('splash') >= 0) && path.endsWith('.txd'))
                    addRange(entry[1], entry[2]);
            }
            indices.push(...Array.from(set).sort((a, b) => a - b));
        }
        let totalBytes = 0;
        for (const index of indices)
            totalBytes += Math.min(chunkSize, maxEnd - index * chunkSize);
        const total = indices.length;
        status.textContent = PRELOAD === 'all' ? 'Downloading all game data...' : 'Starting the game...';

        let cache = await caches.open(CACHE);
        // A failed upgrade can leave another chunk size's manifest in this cache.
        // Keep a valid cache (including a full preload); discard a mismatched one.
        let cachedManifest = null;
        try { cachedManifest = await cache.match(new Request('manifest.json')); } catch (error) {}
        if (cachedManifest) {
            let cachedChunkSize = null;
            try { cachedChunkSize = (await cachedManifest.json()).chunkSize; } catch (error) {}
            if (cachedChunkSize !== null && cachedChunkSize !== manifest.chunkSize) {
                await caches.delete(CACHE);
                cache = await caches.open(CACHE);
            }
        }
        await cache.put(new Request('manifest.json'),
                        new Response(JSON.stringify(manifest), {headers: {'Content-Type': 'application/json'}}));

        let next = 0;
        let done = 0;
        let bytes = 0;
        const updateEvery = Math.max(1, Math.floor(total / 200));

        async function loadChunk(index)
        {
            if (cancelled)
                return;
            const name = String(index).padStart(6, '0') + '.bin';
            const url = new URL('chunks/' + name, location.href);
            if (index >= wasmFirstChunk && index <= wasmLastChunk)
                url.searchParams.set('v', BUILD);
            const request = new Request(url);
            const cached = await cache.match(request);
            let size;
            if (cached) {
                size = Math.min(chunkSize, maxEnd - index * chunkSize);
            } else {
                const response = await fetch(url, {headers: {'x-webandreas-preload': '1'}});
                if (!response.ok)
                    throw new Error(name + ': HTTP ' + response.status);
                const buffer = await response.arrayBuffer();
                if (cancelled)
                    return;
                const headers = new Headers(response.headers);
                headers.delete('content-encoding');
                headers.delete('content-length');
                await cache.put(request, new Response(buffer, {status: 200, headers: headers}));
                size = buffer.byteLength;
            }
            done++;
            bytes += size;
            if (done % updateEvery === 0 || done === total)
                update(done, total, bytes, totalBytes);
        }

        async function runner()
        {
            for (;;) {
                if (cancelled)
                    return;
                const index = indices[next++];
                if (index === undefined)
                    return;
                await loadChunk(index);
            }
        }

        update(0, total, 0, totalBytes);
        await Promise.all(Array.from({length: CONCURRENCY}, runner));
        update(total, total, bytes, totalBytes);
        preloaded = true;
        preloading = false;
    }

    // ---- OPFS packet store ----
    // The only way to remove network stalls from the game's synchronous reads is to keep the whole archive on local
    // storage.  On request (?opfs=1) the page downloads every chunk once into an OPFS file; later launches open a
    // FileSystemSyncAccessHandle in the worker and read that file directly.  If an archive from a previous install is
    // already valid, it is used automatically even without the query.
    async function prepareOpfs()
    {
        if (opfsPrepared)
            return;
        opfsPrepared = true;
        if (!navigator.storage || !navigator.storage.getDirectory)
            return;
        const params = new URLSearchParams(location.search);
        const requested = params.has('opfs') || params.has('install') || !!window.__webandreasForceOpfs;
        let root;
        try {
            root = await navigator.storage.getDirectory();
        } catch (error) {
            return;
        }

        let manifest;
        try {
            const response = await fetch(new URL('manifest.json?fresh=' + Date.now(), location.href), {cache: 'no-store'});
            if (!response.ok)
                return;
            manifest = await response.json();
        } catch (error) {
            return;
        }
        const chunkSize = manifest.chunkSize;
        let maxEnd = 0;
        for (const entry of manifest.files) {
            const end = entry[1] + entry[2];
            if (end > maxEnd)
                maxEnd = end;
        }
        let meta = null;
        let archiveSize = 0;
        try {
            const metaHandle = await root.getFileHandle(OPFS_META);
            meta = JSON.parse(await (await metaHandle.getFile()).text());
            const archiveHandle = await root.getFileHandle(OPFS_ARCHIVE);
            archiveSize = (await archiveHandle.getFile()).size;
        } catch (error) {}

        if (meta && meta.build === BUILD && meta.chunkSize === chunkSize && meta.size === maxEnd &&
            archiveSize >= maxEnd) {
            window.__webandreasOpfs = true;
            return;
        }
        if (!requested || cancelled)
            return;

        if (navigator.storage.persist) {
            try { await navigator.storage.persist(); } catch (error) {}
        }
        const total = Math.ceil(maxEnd / chunkSize);
        let done = 0;
        let bytes = 0;
        status.textContent = 'Installing the local game archive...';
        bar.style.width = '0%';
        try {
            const archiveHandle = await root.getFileHandle(OPFS_ARCHIVE, {create: true});
            const writable = await archiveHandle.createWritable();
            for (let index = 0; index < total; index++) {
                if (cancelled)
                    break;
                const name = String(index).padStart(6, '0') + '.bin';
                const url = new URL('chunks/' + name, location.href);
                url.searchParams.set('opfsinstall', '1');
                const response = await fetch(url);
                if (!response.ok)
                    throw new Error('chunk ' + index + ': HTTP ' + response.status);
                const buffer = await response.arrayBuffer();
                await writable.write({type: 'write', position: index * chunkSize, data: buffer});
                done++;
                bytes += buffer.byteLength;
                if (done % Math.max(1, Math.floor(total / 200)) === 0 || done === total)
                    update(done, total, bytes, maxEnd);
            }
            await writable.close();
            if (cancelled)
                return;
            const metaHandle = await root.getFileHandle(OPFS_META, {create: true});
            const metaWritable = await metaHandle.createWritable();
            await metaWritable.write(JSON.stringify({build: BUILD, chunkSize: chunkSize, size: maxEnd, chunks: total}));
            await metaWritable.close();
            window.__webandreasOpfs = true;
            update(total, total, bytes, maxEnd);
            add('opfs: local game archive installed');
        } catch (error) {
            window.__webandreasOpfs = false;
            add('opfs: local archive unavailable (' + (error && error.message ? error.message : error) + '); streaming');
        }
    }

    // Fill the persistent chunk cache from the splash screen and menus, before the game's synchronous reads ask for the
    // data. The game streams far slower than the page can download, so instead of waiting for a miss, the page downloads
    // each chunk ahead of use. Visual assets go first: they are what shows as model/texture pop-in and frame hitches.
    // ?warm=all also fills the 3.3 GB of audio, ?warm=0 turns the filler off.
    function warmCache()
    {
        if (!startupManifest || PRELOAD === 'all' || window.__webandreasOpfs)
            return;
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (connection && connection.saveData)
            return;
        const warmMode = new URLSearchParams(location.search).get('warm');
        if (warmMode === '0')
            return;
        if (navigator.storage && navigator.storage.persist)
            navigator.storage.persist().catch(function () {});
        setTimeout(function () {
            const chunkSize = startupChunkSize;
            const manifest = startupManifest;
            // 0: data/text/small models, 1: world IMGs, 2: animation/cutscene, 3: radio, 4: sound effects
            const tiers = [[], [], [], [], []];
            const seen = new Set();
            function addRange(offset, size, tier) {
                const first = Math.floor(offset / chunkSize);
                const last = Math.floor((offset + size - 1) / chunkSize);
                for (let i = first; i <= last; i++) {
                    if (seen.has(i))
                        continue;
                    seen.add(i);
                    tiers[tier].push(i);
                }
            }
            for (const entry of manifest.files) {
                const path = entry[0].toLowerCase();
                if (path === '__gta_sa.wasm__')
                    continue;  // fetched with the build's ?v= before start, so it is not this cache key
                let tier = 2;
                if (path.startsWith('data/') || path.startsWith('text/') || path.indexOf('/') < 0)
                    tier = 0;
                else if (path.startsWith('models/') && !path.endsWith('.img'))
                    tier = 0;
                else if (path === 'models/gta3.img' || path === 'models/gta_int.img' || path === 'models/player.img')
                    tier = 1;
                else if (path.startsWith('audio/streams/'))
                    tier = 3;
                else if (path.startsWith('audio/'))
                    tier = 4;
                addRange(entry[1], entry[2], tier);
            }
            const indices = [];
            const lastTier = warmMode === 'all' ? 4 : 2;
            for (let tier = 0; tier <= lastTier; tier++) {
                for (const index of tiers[tier])
                    indices.push(index);
            }
            const total = indices.length;
            let at = 0;
            let active = 0;
            let done = 0;
            window.__webandreasWarm = {total: total, done: 0, cached: 0};
            function urlFor(index) {
                return new URL('chunks/' + String(index).padStart(6, '0') + '.bin', location.href);
            }
            function pump() {
                if (cancelled || document.hidden)
                    return;
                // pointer lock covers gameplay; the read timestamp covers cutscenes, loading screens and menus that
                // are streaming. While either says the game is busy, leave most of the link to its synchronous reads.
                const gameActive = (typeof wantPointerLock !== 'undefined' && wantPointerLock) ||
                    (window.__webandreasLastRead && performance.now() - window.__webandreasLastRead < 750);
                const limit = gameActive ? 2 : 6;
                while (active < limit && at < indices.length) {
                    const index = indices[at++];
                    active++;
                    fetch(urlFor(index), gameActive ? {priority: 'low'} : {})
                        .then(function (response) {
                            if (!response.ok)
                                throw new Error('warm chunk ' + index + ': HTTP ' + response.status);
                            return response.arrayBuffer();
                        })
                        .catch(function () {})
                        .then(function () {
                            active--;
                            done++;
                            if (window.__webandreasWarm)
                                window.__webandreasWarm.done = done;
                            pump();
                        });
                }
            }
            document.addEventListener('visibilitychange', function () {
                if (!document.hidden)
                    pump();
            });
            // skip chunks already in the persistent cache: repeat visits start filling only what is still missing
            caches.open(CACHE).then(function (cache) {
                return cache.keys().then(function (keys) {
                    const have = new Set(keys.map(function (request) { return request.url; }));
                    const missing = indices.filter(function (index) { return !have.has(urlFor(index).href); });
                    indices.length = 0;
                    for (const index of missing)
                        indices.push(index);
                    window.__webandreasWarm.total = indices.length;
                    window.__webandreasWarm.cached = have.size;
                    pump();
                });
            }).catch(function () { pump(); });
        }, 1000);
    }

    window.startAfterPreload = async function () {
        if (overlay)
            overlay.classList.add('wa-show');
        if (preloaded) {
            await prepareOpfs();
            if (window.start)
                window.start();
            else
                hide();
            warmCache();
            return;
        }
        if (preloading)
            return;
        try {
            await prepareOpfs();
            if (cancelled)
                return;
            if (!window.__webandreasOpfs)
                await preload();
            if (cancelled)
                return;
            status.textContent = 'Ready.';
            if (window.start)
                window.start();
            else
                hide();
            warmCache();
        } catch (error) {
            fail(error);
        }
    };
})();
