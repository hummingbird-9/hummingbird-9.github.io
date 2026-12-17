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
    let lastFailure = "No relay accepted the WebSocket upgrade.";

    // Each new Wisp session is assigned to the next backend. If a backend cannot
    // complete its upgrade, try the remaining workers before returning an error.
    for (let offset = 0; offset < RELAY_BINDINGS.length; offset += 1) {
      const bindingName = RELAY_BINDINGS[(start + offset) % RELAY_BINDINGS.length];
      const backend = env[bindingName];
      if (!backend || typeof backend.fetch !== "function") {
        lastFailure = `${bindingName} service binding is unavailable.`;
        continue;
      }

      try {
        const response = await backend.fetch(request.clone());
        if (response.status === 101 && response.webSocket) {
          // Returning the original upgrade response preserves the WebSocket tunnel.
          return response;
        }
        lastFailure = `${bindingName} returned HTTP ${response.status}.`;
      } catch {
        lastFailure = `${bindingName} could not accept the connection.`;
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
