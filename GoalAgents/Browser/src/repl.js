import repl from 'node:repl';
import { DEFAULTS } from './config.js';
import { createDriver } from './drivers/index.js';

function parseArgs(argv) {
  const opts = { browser: 'cdp', port: DEFAULTS.port, headless: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--browser' || arg === '-b') opts.browser = argv[++i];
    else if (arg === '--port' || arg === '-p') opts.port = Number(argv[++i]);
    else if (arg === '--exe') opts.executablePath = argv[++i];
    else if (arg === '--headless') opts.headless = true;
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const driver = createDriver(opts.browser, opts);
await driver.launch();

console.log(`Connected to ${opts.browser} via CDP (port ${opts.port}).`);
console.log('Available in REPL: driver, cdp (supports top-level await)');

const server = repl.start({
  prompt: 'cdp> ',
  useGlobal: false,
});

server.context.driver = driver;
server.context.cdp = driver.cdp;

server.on('exit', async () => {
  if (opts.browser === 'cdp') {
    await driver.cdp?.close().catch(() => {});
  } else {
    await driver.close();
  }
  process.exit(0);
});
