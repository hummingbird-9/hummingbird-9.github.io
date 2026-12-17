import * as workers from "@cryosleep/wisp/workers";

// Cloudflare Workers document six simultaneous outbound connections per request.
// Keep active Wisp TCP streams within that platform limit.
const WISP_OPTIONS = Object.freeze({
  udp: false,
  streams: 6,
  buffer: 128,
  timeout: 10_000,
  motd: "HummingProxy Wisp v2 relay"
});

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return Response.json(
        { ready: true, protocol: 2, udp: false },
        { headers: { "cache-control": "no-store" } }
      );
    }

    if (url.pathname !== "/") {
      return new Response("Not found.", {
        status: 404,
        headers: { "cache-control": "no-store" }
      });
    }

    const upgrade = request.headers.get("Upgrade") || "";
    if (request.method !== "GET" || upgrade.toLowerCase() !== "websocket") {
      return new Response("HummingProxy Wisp v2 endpoint. WebSocket upgrade required.", {
        status: 426,
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "upgrade": "websocket",
          "cache-control": "no-store"
        }
      });
    }

    return workers.handle(request, WISP_OPTIONS);
  }
};
