# HummingProxy Wisp relay pool

This deploys three private Wisp-RS backend Workers and one small public router.

## Layout

- `hummingproxy-wisp-1`, `hummingproxy-wisp-2`, and `hummingproxy-wisp-3` run the same pinned Wisp-RS build.
- `hummingproxy-wisp-router` is the only public relay URL. Its service bindings distribute new WebSocket sessions round-robin across the three backends and try another backend if the selected one cannot complete the WebSocket upgrade.
- The HummingProxy Settings panel keeps direct Anura and Mercury WebSocket choices for troubleshooting.

The router returns a backend's WebSocket upgrade response unchanged. It does not inspect or buffer Wisp traffic. When a Wisp-RS session drains and closes (for example, with close code 1013 at its free-plan subrequest budget), a later Wisp connection is routed to the next backend. A live TCP stream is not migrated in place; requests using that stream can fail while the client opens a new connection.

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
