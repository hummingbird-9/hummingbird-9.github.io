// Public entry point for the three private HummingProxy Wisp-RS workers.
// Service bindings forward the WebSocket upgrade directly; the router never reads
// or modifies tunneled Wisp packets.
const RELAY_BINDINGS = Object.freeze(["RELAY_ONE", "RELAY_TWO", "RELAY_THREE"]);
function chooseRelayStart() {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] % RELAY_BINDINGS.length;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS" && url.pathname === "/health") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
          "cache-control": "no-store"
        }
      });
    }
    if (request.method === "GET" && url.pathname === "/health") {
      const ready = RELAY_BINDINGS.every(name => env[name] && typeof env[name].fetch === "function");
      return Response.json(
        { ready, relays: ready ? 3 : 0 },
        {
          status: ready ? 200 : 503,
          headers: {
            "access-control-allow-origin": "*",
            "cache-control": "no-store"
          }
        }
      );
    }

    const upgrade = request.headers.get("Upgrade") || "";
    if (request.method !== "GET" || upgrade.toLowerCase() !== "websocket") {
      return new Response("HummingProxy Wisp relay pool. WebSocket upgrade required.", {
        status: 426,
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "upgrade": "websocket",
          "cache-control": "no-store"
        }
      });
    }

    // Isolates do not share mutable globals, so choose independently per connection.
    const start = chooseRelayStart();
    const handshakeTimeoutMs = 2500;

    // Each new Wisp session is assigned to the next backend. If a backend cannot
    // complete its upgrade, try the remaining workers before returning an error.
    for (let offset = 0; offset < RELAY_BINDINGS.length; offset += 1) {
      const bindingName = RELAY_BINDINGS[(start + offset) % RELAY_BINDINGS.length];
      const backend = env[bindingName];
      if (!backend || typeof backend.fetch !== "function") {
        continue;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), handshakeTimeoutMs);
      try {
        const backendRequest = new Request(request, { signal: controller.signal });
        const response = await backend.fetch(backendRequest);
        clearTimeout(timeout);
        if (response.status === 101 && response.webSocket) {
          // Clear the handshake timer before returning so it cannot kill the live tunnel.
          return response;
        }
      } catch {
        clearTimeout(timeout);
        // Try the next Worker when this backend errors or its handshake times out.
      }
    }

    return new Response("All HummingProxy Wisp workers are temporarily unavailable. Retry the connection.", {
      status: 503,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "retry-after": "2",
        "cache-control": "no-store"
      }
    });
  }
};
