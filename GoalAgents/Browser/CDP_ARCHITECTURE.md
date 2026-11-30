# CDP Architecture & Request/Response Flow

## 1. Architecture Diagram

```mermaid
sequenceDiagram
    autonumber
    participant App as Node App (index.js / repl.js)
    participant Driver as CdpDriver (src/drivers/cdpDriver.js)
    participant Client as CdpClient (src/cdp/client.js)
    participant HTTP as Browser HTTP Endpoint (127.0.0.1:9222)
    participant WS as Browser CDP WebSocket (/devtools/page/<id>)
    participant Page as Browser Page / V8 Runtime

    App->>Driver: driver.launch()
    Driver->>HTTP: spawn browser --remote-debugging-port=9222
    Driver->>HTTP: GET /json/list
    HTTP-->>Driver: [{ id, type: "page", webSocketDebuggerUrl }]
    Driver->>Client: new CdpClient(webSocketDebuggerUrl).connect()
    Client->>WS: WebSocket handshake (single full-duplex connection)

    Note over Client,WS: Both Commands (with id) and Events (no id) share this WebSocket

    App->>Driver: await driver.evaluate("document.title")
    Driver->>Client: cdp.send("Runtime.evaluate", { expression, returnByValue: true })
    Client->>WS: {"id":3,"method":"Runtime.evaluate","params":{...}}
    WS->>Page: Execute JS in page's V8 isolate
    Page-->>WS: Return serialized value
    WS-->>Client: {"id":3,"result":{"result":{"type":"string","value":"..."}}}
    Client-->>Driver: Promise resolves with msg.result
    Driver-->>App: Returns res.result.value

    Page-->>WS: Page loads / console.log() called
    WS-->>Client: {"method":"Runtime.consoleAPICalled","params":{...}} (no id)
    Client-->>App: Dispatches to listeners.get(msg.method)
```

---

## 2. Where is the API to send commands?

There is **no separate HTTP endpoint** for sending commands — once you connect to `webSocketDebuggerUrl`, **that same WebSocket** is used for both:
- **Outgoing commands** (request/response)
- **Incoming events** (pub/sub)

In [src/cdp/client.js](./src/cdp/client.js):
- **Send commands:** `CdpClient.send(method, params)`
  - Assigns a unique integer `id = this.nextId++`
  - Saves `{ resolve, reject }` in `this.pending.set(id, ...)`
  - Sends `JSON.stringify({ id, method, params })` over `this.ws`
- **Subscribe to events:** `CdpClient.on(eventName, handler)`
  - Registers `handler` in `this.listeners.get(eventName)`
- **Demultiplex incoming messages** (`ws.addEventListener('message', ...)`):
  - If `msg.id !== undefined` → it is a **command response** → looks up `this.pending.get(msg.id)` and resolves/rejects the Promise.
  - Else if `msg.method` → it is an **event** → invokes all callbacks in `this.listeners.get(msg.method)`.

---

## 3. Step-by-Step: How `evaluate(...)` Reaches the Browser and Comes Back

1. **Launch browser with CDP enabled** (`ChromeDriver` / `EdgeDriver` / `FirefoxDriver`):
   - Spawns the browser binary with `--remote-debugging-port=9222` and a dedicated `--user-data-dir`.
2. **Discover target WebSocket URL** (`CdpClient.discoverPageTarget(9222)`):
   - Polls `GET http://127.0.0.1:9222/json/list`.
   - Picks the active `"type": "page"` entry and reads its `webSocketDebuggerUrl` (e.g. `ws://127.0.0.1:9222/devtools/page/ABC123`).
3. **Connect & enable domains** (`CdpDriver.connectToPort`):
   - Opens the WebSocket to `webSocketDebuggerUrl`.
   - Calls `cdp.send('Page.enable')` and `cdp.send('Runtime.enable')` so the browser turns on page lifecycle and JS runtime events/execution.
4. **Call `driver.evaluate('document.title')`**:
   - Calls `cdp.send('Runtime.evaluate', { expression: 'document.title', returnByValue: true, awaitPromise: true })`.
   - `CdpClient` sends `{"id":3,"method":"Runtime.evaluate","params":{...}}` over the WebSocket and awaits the Promise stored in `pending.get(3)`.
5. **Browser executes & responds**:
   - Chromium routes `Runtime.evaluate` to target `ABC123`'s V8 JavaScript isolate.
   - V8 evaluates `document.title` (and awaits it if it returns a Promise, because `awaitPromise: true`).
   - Because `returnByValue: true` is set, Chromium serializes the JS result to JSON and sends back:
     ```json
     {
       "id": 3,
       "result": {
         "result": { "type": "string", "value": "Google Store" }
       }
     }
     ```
6. **Return to caller**:
   - `CdpClient`'s `message` listener sees `msg.id === 3`, removes `3` from `pending`, and resolves the Promise with `msg.result`.
   - `CdpDriver.evaluate()` checks `res.exceptionDetails` (throwing if the page JS threw an error) and returns `res.result?.value` (`"Google Store"`).
