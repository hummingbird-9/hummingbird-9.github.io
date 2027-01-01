'use strict';

/*
 * Serves the chunk archive to the game's synchronous file reads.
 *
 * The whole job is: cache first, network only on a miss, and make a request for
 * a chunk that is already being downloaded wait for that same download instead
 * of starting a second one.  Read-ahead is done by chunkfs.js in the game worker;
 * this worker deliberately has no scheduler, messages or aborts, so it cannot
 * compete with the game or add work to its read path.
 */
// Keep the old cache name: the 1 MiB game archive is unchanged, and only the
// wasm chunks at the end of the archive are fetched with a new ?v= URL.
const CACHE = 'webandreas-2026-12-05-fps-43';
const inflight = new Map();

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys
            .filter((key) => key.startsWith('webandreas-') && key !== CACHE)
            .map((key) => caches.delete(key)));
        await self.clients.claim();
    })());
});

function chunkKey(url, path)
{
    return path.endsWith('/manifest.json')
        ? new Request(url.origin + path)
        : new Request(url.href);
}

// Chrome/Firefox give the service worker the decoded body but keep the Content-Encoding header. A Response cached or
// returned like that can be decoded a second time by a later CacheStorage hit, so strip the encoding headers. The
// compressed transfer still happens on the wire; only the response handed to the page/cache is clean.
function cleanResponse(response)
{
    if (!response.headers.has('content-encoding'))
        return response;
    const headers = new Headers(response.headers);
    headers.delete('content-encoding');
    headers.delete('content-length');
    return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: headers,
    });
}

async function serve(request, url, path)
{
    // the loader asks for the manifest with ?fresh=<timestamp> to bypass a
    // possibly stale cache left by an older build
    if (path.endsWith('/manifest.json') && url.searchParams.has('fresh'))
        return fetch(request, {cache: 'no-store'});

    const cache = await caches.open(CACHE);
    const key = chunkKey(url, path);
    let hit = await cache.match(key);
    if (hit)
        return cleanResponse(hit);

    const pending = inflight.get(key.url);
    if (pending) {
        try { await pending; } catch (error) {}
        hit = await cache.match(key);
        if (hit)
            return cleanResponse(hit);
    }

    const promise = (async () => {
        const response = cleanResponse(await fetch(request));
        if (response.ok) {
            try {
                // finish the cache write before another read can join this download
                await cache.put(key, response.clone());
            } catch (error) {
                // quota or a failed clone: the network response is still usable
            }
        }
        return response;
    })();
    inflight.set(key.url, promise);
    try {
        return await promise;
    } finally {
        inflight.delete(key.url);
    }
}

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin)
        return;
    // the one-time OPFS installer downloads the whole archive: do not duplicate 4.7 GB in Cache Storage
    if (url.searchParams.has('opfsinstall'))
        return;
    const path = url.pathname;
    if (!path.includes('/chunks/') && !path.endsWith('/manifest.json'))
        return;
    event.respondWith(serve(event.request, url, path));
});
