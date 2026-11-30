###### start chrome browser
```powershell
Start-Process "$env:LOCALAPPDATA\ms-playwright\chromium-1255\chrome-win64\chrome.exe" -ArgumentList "--remote-debugging-port=9222", "--user-data-dir=$env:TEMP\pw-cdp-9222", "--no-first-run", "--no-default-browser-check", "about:blank"
```

---

## CDP Research Notes (Wiki)

### 1. How CDP Communication Works
1. **Launch with Remote Debugging:** Start Chrome, Chrome for Testing, Edge, or Firefox with `--remote-debugging-port=9222` and a dedicated `--user-data-dir`.
2. **HTTP Target Discovery:** Query `GET http://127.0.0.1:9222/json/list` to get the active page target's `webSocketDebuggerUrl` (e.g. `ws://127.0.0.1:9222/devtools/page/<targetId>`).
3. **Single Full-Duplex WebSocket:** Both **commands** and **events** travel as JSON over this single WebSocket connection — there is no separate HTTP API for sending commands.

### 2. Wire Protocol: JSON Requests, JSON Responses, and Events

- **Outgoing Command (`id` + `method` + `params`):**
  ```text
  2026-11-30T05:27:42.475Z >>> SEND {"id":4,"method":"Runtime.evaluate","params":{"expression":"document.title","returnByValue":true,"awaitPromise":true}}
  ```
- **Incoming Response (matching `id` + `result`):**
  ```text
  2026-11-30T05:27:42.476Z <<< RECV {"id":4,"result":{"result":{"type":"string","value":"DevTools"}}}
  ```
- **Incoming Event (no `id`, only `method` + `params`):**
  - Pushed asynchronously by the browser when subscribed domains are enabled (e.g. `Runtime.enable` emits `Runtime.consoleAPICalled`; `Page.enable` emits `Page.loadEventFired`).

In [src/cdp/client.js](./src/cdp/client.js), `CdpClient.send(method, params)` correlates each request/response by `id` via `this.pending`, while messages without an `id` are dispatched to `this.listeners` registered via `CdpClient.on(eventName, handler)`.

### 3. Executing JS in the Page (`Runtime.evaluate`)
- `Runtime.evaluate` executes the expression inside the target page's **V8 isolate**.
- `returnByValue: true` tells Chromium to JSON-serialize the return value instead of returning a remote object handle.
- `awaitPromise: true` awaits Promise results before sending the JSON response.
- Any `console.log(...)` executed during evaluation triggers a separate `Runtime.consoleAPICalled` event (no `id`), while the expression's return value (e.g. `undefined` for `console.log`) comes back in the `Runtime.evaluate` response (matching `id`).

### 4. Browser Driver Notes
- **Chrome / Chrome for Testing & Edge:** Natively expose `/json/list` and full CDP over WebSocket. Launching directly with `--remote-debugging-port` avoids `--enable-automation`, keeping `navigator.webdriver` as `false`.
- **Firefox:** Newer Firefox releases are deprecating CDP in favor of WebDriver BiDi.
- **Architecture Diagram:** See [CDP_ARCHITECTURE.md](./CDP_ARCHITECTURE.md).

### 5. Commands & Wire Logging
- Start interactive Node REPL (exposes `driver` and `cdp` with top-level `await`):
  ```powershell
  npm run repl
  ```
- Run the Google Store Pixel flow (`chrome` / `edge` / `firefox` / `cdp`):
  ```powershell
  npm run start:chrome
  npm run start:edge
  npm run start:cdp
  ```
- Inspect raw JSON wire traffic in `cdp-wire.log` (or set `$env:CDP_LOG = "1"` for live console output):
  ```powershell
  Get-Content .\cdp-wire.log -Wait
  ```

