// Relay Wisp sessions over WebSockets.
// Deploy to each HummingProxy relay Worker.
import { connect } from 'cloudflare:sockets';

const KIND = { CONNECT: 1, DATA: 2, CONTINUE: 3, CLOSE: 4, INFO: 5 };
const REASON = {
  VOLUNTARY: 2,
  NETWORK: 3,
  INCOMPATIBLE: 4,
  INVALID: 65,
  UNREACHABLE: 66,
  TIMEOUT: 67,
  REFUSED: 68,
  THROTTLED: 73
};
const CONFIRM_EXTENSION = 5;
const BUFFER_CHUNKS = 128;
const MAX_STREAMS = 256;
const MAX_DATA = 64 * 1024;
const CONNECT_TIMEOUT_MS = 8000;
// Queued WebSocket data counts against isolate memory.
// Limit queued data for slow clients.
const OUTGOING_HIGH_WATER = 2 * 1024 * 1024;
const OUTGOING_WAIT_MS = 2;

const decoder = new TextDecoder('utf-8', { fatal: true });
const encoder = new TextEncoder();
const pause = ms => (typeof scheduler !== 'undefined' && scheduler && typeof scheduler.wait === 'function')
  ? scheduler.wait(ms)
  : new Promise(resolve => setTimeout(resolve, ms));

function makeFrame(kind, stream, size) {
  const out = new Uint8Array(5 + size);
  out[0] = kind;
  out[1] = stream & 255;
  out[2] = (stream >>> 8) & 255;
  out[3] = (stream >>> 16) & 255;
  out[4] = (stream >>> 24) & 255;
  return out;
}

function closeFrame(stream, reason) {
  const out = makeFrame(KIND.CLOSE, stream, 1);
  out[5] = reason;
  return out;
}

function continueFrame(stream, buffer) {
  const out = makeFrame(KIND.CONTINUE, stream, 4);
  out[5] = buffer & 255;
  out[6] = (buffer >>> 8) & 255;
  out[7] = (buffer >>> 16) & 255;
  out[8] = (buffer >>> 24) & 255;
  return out;
}

function dataFrame(stream, chunk) {
  const out = makeFrame(KIND.DATA, stream, chunk.length);
  out.set(chunk, 5);
  return out;
}

function infoFrame() {
  // Wisp v2 hello packet.
  return new Uint8Array([KIND.INFO, 0, 0, 0, 0, 2, 0, CONFIRM_EXTENSION, 0, 0, 0, 0]);
}

function acceptRelay(request, ws) {
  let closed = false;
  let state = 'open';
  const streams = new Map();

  const send = (frame) => {
    if (closed) return;
    try {
      ws.send(frame);
    } catch {
      shutdown(REASON.NETWORK);
    }
  };

  const waitForSendRoom = async () => {
    while (!closed && typeof ws.bufferedAmount === 'number' && ws.bufferedAmount > OUTGOING_HIGH_WATER) {
      await pause(OUTGOING_WAIT_MS);
    }
  };

  const endStream = (id, stream, reason, tell = true) => {
    if (!stream || stream.done) return;
    stream.done = true;
    streams.delete(id);
    clearTimeout(stream.timer);
    try {
      stream.abort.abort();
    } catch {}
    try {
      stream.socket?.close();
    } catch {}
    if (tell) send(closeFrame(id, reason));
  };

  const shutdown = (reason) => {
    if (closed) return;
    if (reason !== undefined) send(closeFrame(0, reason));
    closed = true;
    state = 'closed';
    for (const [id, stream] of streams) endStream(id, stream, REASON.UNKNOWN, false);
    try {
      ws.close(1000);
    } catch {}
  };

  async function drain(id, stream) {
    if (stream.writing || !stream.socket || stream.done) return;
    stream.writing = true;
    const writer = stream.socket.writable.getWriter();
    try {
      while (stream.queue.length && !stream.done) {
        await writer.write(stream.queue.shift());
        stream.written++;
        if (stream.written >= BUFFER_CHUNKS / 2) {
          stream.written = 0;
          send(continueFrame(id, Math.max(0, BUFFER_CHUNKS - stream.queue.length)));
        }
      }
    } catch {
      endStream(id, stream, REASON.NETWORK);
    } finally {
      try {
        writer.releaseLock();
      } catch {}
      stream.writing = false;
    }
    if (stream.queue.length && !stream.done) void drain(id, stream);
  }

  async function pump(id, stream, readable) {
    const reader = readable.getReader();
    try {
      while (!stream.done) {
        const { value, done } = await reader.read();
        if (done) break;
        if (stream.done) return;
        for (let at = 0; at < value.length; at += MAX_DATA) {
          if (stream.done) return;
          await waitForSendRoom();
          if (stream.done || closed) return;
          send(dataFrame(id, value.subarray(at, Math.min(at + MAX_DATA, value.length))));
        }
      }
      endStream(id, stream, REASON.VOLUNTARY);
    } catch {
      endStream(id, stream, REASON.NETWORK);
    } finally {
      try {
        reader.releaseLock();
      } catch {}
    }
  }

  async function openStream(id, host, port) {
    if (id === 0 || port === 0 || !host || streams.has(id)) {
      send(closeFrame(id, REASON.INVALID));
      return;
    }
    if (streams.size >= MAX_STREAMS) {
      send(closeFrame(id, REASON.THROTTLED));
      return;
    }
    const abort = new AbortController();
    const stream = { done: false, socket: null, queue: [], writing: false, written: 0, abort, timer: 0 };
    streams.set(id, stream);
    let socket;
    try {
      socket = connect({ hostname: host.replace(/^\[|\]$/g, ''), port });
      stream.socket = socket;
      abort.signal.addEventListener('abort', () => {
        try {
          socket.close();
        } catch {}
      }, { once: true });
      stream.timer = setTimeout(() => abort.abort(), CONNECT_TIMEOUT_MS);
      await socket.opened;
    } catch (error) {
      clearTimeout(stream.timer);
      if (stream.done) return;
      const message = String(error?.message || error).toLowerCase();
      const reason = abort.signal.aborted
        ? REASON.TIMEOUT
        : message.includes('refus')
          ? REASON.REFUSED
          : message.includes('timeout') || message.includes('timed out')
            ? REASON.TIMEOUT
            : REASON.UNREACHABLE;
      endStream(id, stream, reason);
      return;
    }
    clearTimeout(stream.timer);
    if (stream.done) {
      try {
        socket.close();
      } catch {}
      return;
    }
    send(continueFrame(id, Math.max(0, BUFFER_CHUNKS - stream.queue.length)));
    void drain(id, stream);
    void pump(id, stream, socket.readable);
  }

  function receive(bytes) {
    if (closed || bytes.length < 5) {
      if (!closed) shutdown(REASON.UNKNOWN);
      return;
    }
    const kind = bytes[0];
    const streamId = (bytes[1] | (bytes[2] << 8) | (bytes[3] << 16) | (bytes[4] << 24)) >>> 0;
    if (state === 'hello') {
      if (kind === KIND.CLOSE && streamId === 0) {
        shutdown();
        return;
      }
      if (kind !== KIND.INFO || streamId !== 0 || bytes.length < 7 || bytes[5] !== 2) {
        shutdown(bytes.length >= 7 && bytes[5] !== 2 ? REASON.INCOMPATIBLE : REASON.UNKNOWN);
        return;
      }
      state = 'open';
      send(continueFrame(0, BUFFER_CHUNKS));
      return;
    }
    if (state !== 'open') return;
    if (kind === KIND.CONNECT) {
      if (bytes.length < 9 || bytes[5] !== 1) {
        send(closeFrame(streamId, REASON.INVALID));
        return;
      }
      const port = bytes[6] | (bytes[7] << 8);
      let host = '';
      try {
        host = decoder.decode(bytes.subarray(8));
      } catch {
        send(closeFrame(streamId, REASON.INVALID));
        return;
      }
      void openStream(streamId, host, port);
      return;
    }
    if (kind === KIND.CLOSE) {
      if (streamId === 0) {
        shutdown();
        return;
      }
      const stream = streams.get(streamId);
      if (stream) endStream(streamId, stream, bytes.length > 5 ? bytes[5] : REASON.VOLUNTARY, false);
      return;
    }
    if (kind === KIND.DATA) {
      const stream = streams.get(streamId);
      if (!stream || stream.done) return;
      if (stream.queue.length >= BUFFER_CHUNKS * 2) {
        endStream(streamId, stream, REASON.THROTTLED);
        return;
      }
      stream.queue.push(bytes.slice(5));
      void drain(streamId, stream);
    }
  }

  return {
    start(v2) {
      if (v2) {
        state = 'hello';
        send(infoFrame());
      } else {
        state = 'open';
        send(continueFrame(0, BUFFER_CHUNKS));
      }
    },
    receive(bytes) {
      receive(bytes);
    },
    close() {
      shutdown();
    }
  };
}

function handleWebSocket(request) {
  const protocol = request.headers.get('sec-websocket-protocol')?.split(',')[0]?.trim();
  const pair = new WebSocketPair();
  const [client, server] = [pair[0], pair[1]];
  server.accept();
  server.binaryType = 'arraybuffer';
  const relay = acceptRelay(request, server);
  relay.start(Boolean(protocol));
  server.addEventListener('message', (event) => {
    if (!(event.data instanceof ArrayBuffer)) {
      relay.close();
      return;
    }
    relay.receive(new Uint8Array(event.data));
  });
  server.addEventListener('close', () => relay.close());
  server.addEventListener('error', () => relay.close());
  const headers = protocol ? { 'sec-websocket-protocol': protocol } : undefined;
  return new Response(null, { status: 101, webSocket: client, headers });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ ready: true, relays: 1, protocol: 1, v2: true, pool: 3 }), {
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' }
      });
    }
    if (url.pathname !== '/' && url.pathname !== '') {
      return new Response('Not found', { status: 404 });
    }
    if ((request.headers.get('upgrade') || '').toLowerCase() !== 'websocket') {
      return new Response('HummingProxy Wisp relay. Connect with a WebSocket.', {
        status: 200,
        headers: { 'content-type': 'text/plain; charset=utf-8' }
      });
    }
    return handleWebSocket(request);
  }
};
