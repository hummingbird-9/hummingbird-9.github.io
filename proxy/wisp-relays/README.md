# HummingProxy Wisp relay pool

This deploys three private Wisp-RS backend Workers and one small public router.

## Layout

- `hummingproxy-wisp-1`, `hummingproxy-wisp-2`, and `hummingproxy-wisp-3` run the same pinned Wisp-RS build.
- `hummingproxy-wisp-router` is the only public relay URL. Its service bindings distribute new WebSocket sessions across the three backends using a per-connection random starting backend, then try the remaining backends if an upgrade fails or takes more than 2.5 seconds. This avoids depending on an isolate-local counter, which Cloudflare does not share globally.
- The HummingProxy Settings panel keeps direct Anura and Mercury WebSocket choices for troubleshooting.

The router exposes a CORS-enabled `/health` endpoint that reports whether all three service bindings are configured. HummingProxy checks this endpoint before attempting the pool's WebSocket, then falls back directly to Anura or Mercury while the pool is not deployed. The router returns a backend's WebSocket upgrade response unchanged. It does not inspect or buffer Wisp traffic. A later Wisp connection gets a fresh backend choice and handshake failures are retried against the other backends. A live TCP stream is not migrated in place. Also, one HummingProxy client currently uses one multiplexed Wisp WebSocket at a time, so this pool spreads separate client sessions across backends; it does not split one client's individual TCP streams across all three Workers or detect a merely slow-but-open backend.

## Free-plan configuration

The backend settings keep Wisp-RS below Cloudflare's Free-plan per-invocation limits:

- `CONNECT_HEADS=3`, `FETCH_HEADS=4`
- `SUBREQUEST_SOFT_LIMIT=47` (the Worker drains before the 50-subrequest hard limit)
- `CPU_UNITS_SOFT=16000`

Three Worker instances give each WebSocket session a separate invocation budget. They do **not** multiply the account-wide daily request allowance. This is intended to work on Cloudflare Workers Free; no Durable Objects, Containers, paid plan, or paid load balancer are used.

## Deployment

The GitHub Actions workflow fetches the MIT-licensed upstream project `sriail/wisp-rs` at commit `c89125763cf789e743dd40c0008a3bb605dee5c2`, builds it once, and deploys all four Workers.

To enable deployment, add a repository Actions secret named `CLOUDFLARE_API_TOKEN` with permission to edit Workers Scripts in the HummingProxy Cloudflare account. The workflow already contains the account ID. It still builds when the secret is absent, but skips the deployment step; after adding the secret, run **Deploy HummingProxy Wisp relay pool** from the Actions tab.

The upstream source and its MIT license are fetched from the pinned commit during every build. The upstream project is at https://github.com/sriail/wisp-rs.
