import fs from 'node:fs';
import { DEFAULTS } from '../config.js';

export class CdpClient {
  constructor(wsUrl, options = {}) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.logFile = options.logFile ?? DEFAULTS.cdpLogFile;
    this.logConsole = options.logConsole ?? DEFAULTS.cdpLogConsole;
  }

  _logWire(direction, rawJson) {
    let preview = rawJson;
    if (rawJson.length > 2000 && rawJson.includes('"data":"')) {
      preview = rawJson.replace(/"data":"[^"]{200,}"/, '"data":"<base64 truncated>"');
    }
    const line = `${new Date().toISOString()} ${direction} ${preview}\n`;
    if (this.logFile) {
      fs.appendFile(this.logFile, line, () => {});
    }
    if (this.logConsole) {
      process.stdout.write(line);
    }
  }

  static async discoverPageTarget(port = 9222, timeoutMs = 15000) {
    const deadline = Date.now() + timeoutMs;
    const url = `http://127.0.0.1:${port}/json/list`;

    while (Date.now() < deadline) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const targets = await res.json();
          const page =
            targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl) ||
            targets.find((t) => t.webSocketDebuggerUrl);
          if (page?.webSocketDebuggerUrl) {
            return page.webSocketDebuggerUrl;
          }
        }
      } catch {
        // Browser may still be starting up
      }
      await new Promise((r) => setTimeout(r, 250));
    }

    throw new Error(`Timed out waiting for CDP target on http://127.0.0.1:${port}/json/list`);
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;

      ws.addEventListener('open', () => resolve(), { once: true });
      ws.addEventListener('error', (err) => reject(err.error || new Error('WebSocket connection error')), { once: true });

      ws.addEventListener('message', (event) => {
        const raw = typeof event.data === 'string' ? event.data : event.data.toString();
        this._logWire('<<< RECV', raw);
        const msg = JSON.parse(raw);
        if (msg.id !== undefined) {
          const entry = this.pending.get(msg.id);
          if (!entry) return;
          this.pending.delete(msg.id);
          if (msg.error) {
            entry.reject(new Error(`CDP error (${msg.error.code}): ${msg.error.message}`));
          } else {
            entry.resolve(msg.result);
          }
        } else if (msg.method) {
          const handlers = this.listeners.get(msg.method);
          if (handlers) {
            for (const handler of handlers) {
              handler(msg.params || {});
            }
          }
        }
      });

      ws.addEventListener('close', () => {
        for (const [, entry] of this.pending) {
          entry.reject(new Error('CDP WebSocket closed'));
        }
        this.pending.clear();
      });
    });
  }

  send(method, params = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('CDP WebSocket is not open'));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      const payload = JSON.stringify({ id, method, params });
      this._logWire('>>> SEND', payload);
      this.ws.send(payload);
    });
  }

  on(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(handler);
    return () => this.listeners.get(eventName)?.delete(handler);
  }

  async close() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.close();
    }
    this.ws = null;
  }
}
