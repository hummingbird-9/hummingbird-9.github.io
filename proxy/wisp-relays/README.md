# HummingProxy Wisp v2 relay pool

The three Cloudflare Workers in this directory run the same Wisp v2 server.
The public router in ../wisp-router assigns each new WebSocket session to one
backend and retries another backend if the initial WebSocket upgrade fails.

The relay uses the Cloudflare Workers adapter from `@cryosleep/wisp`.
It advertises TCP only because the Workers adapter does not provide outbound
UDP. The stream limit is six to match Cloudflare's documented maximum of six
simultaneous outgoing connections per request.

The pool remains disabled in `../HummingEngine/static/wisp.txt` until the
deployment workflow has deployed all three relays and the public router.
