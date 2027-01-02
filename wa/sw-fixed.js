'use strict';

/*
 * Serves the chunk archive to the game's synchronous file reads.
 *
 * Cache first, network only on a miss, and a request for a chunk that is
 * already downloading waits for that same download. A network failure or a
 * temporary worker error is retried a few times; when every try fails the
 * worker answers with a 503 Response instead of rejecting the FetchEvent, so
 * the page never sees an uncaught "Failed to fetch" storm and the game's
 * next read can ask again.
 */
// Keep the cache name: the 1 MiB game archive is unchanged, and only the wasm
// chunks at the end of the archive are fetched with a new ?v= URL.
const CACHE = 'webandreas-2026-12-05-fps-43';
const inflight = new Map();
const RETRY_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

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
// returned like that can be decoded a second time by a later CacheStorage hit, so strip the encoding headers.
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

function sleep(ms)
{
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function unavailable()
{
    return new Response('chunk temporarily unavailable', {
        status: 503,
        statusText: 'Service Unavailable',
        headers: {
            'content-type': 'text/plain; charset=utf-8',
            'cache-control': 'no-store',
            'retry-after': '1',
        },
    });
}

// Fetch with retries. Never throws: a network error or a retryable HTTP status
// is tried again with a short backoff, and the last failure becomes a 503
// Response so the FetchEvent always resolves with a Response.
async function fetchWithRetry(request, init)
{
    let last = null;
    for (let attempt = 0; attempt < 4; attempt++) {
        try {
            const response = await fetch(request, init);
            if (response.ok || !RETRY_STATUS.has(response.status))
                return cleanResponse(response);
            last = cleanResponse(response);
            try { if (last.body) await last.body.cancel(); } catch (error) {}
        } catch (error) {
            last = null;
        }
        await sleep(300 * (attempt + 1));
    }
    return last || unavailable();
}

async function serve(request, url, path)
{
    try {
        // the loader asks for the manifest with ?fresh=<timestamp> to bypass a
        // possibly stale cache left by an older build
        if (path.endsWith('/manifest.json') && url.searchParams.has('fresh'))
            return await fetchWithRetry(request, {cache: 'no-store'});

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
            const response = await fetchWithRetry(request);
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
    } catch (error) {
        return unavailable();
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
