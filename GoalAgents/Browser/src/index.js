import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { DEFAULTS } from './config.js';
import { createDriver } from './drivers/index.js';
import { runGoogleStorePixelFlow } from './flows/googleStorePixel.js';

function parseArgs(argv) {
  const opts = {
    browser: DEFAULTS.browser,
    port: DEFAULTS.port,
    headless: false,
    wait: true,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    switch (arg) {
      case '--browser':
      case '-b':
        opts.browser = next;
        i++;
        break;
      case '--port':
      case '-p':
        opts.port = Number(next);
        i++;
        break;
      case '--exe':
        opts.executablePath = next;
        i++;
        break;
      case '--url':
        opts.url = next;
        i++;
        break;
      case '--model':
        opts.model = next;
        i++;
        break;
      case '--color':
        opts.color = next;
        i++;
        break;
      case '--storage':
        opts.storage = next;
        i++;
        break;
      case '--carrier':
        opts.carrier = next;
        i++;
        break;
      case '--screenshot':
        opts.screenshot = next;
        i++;
        break;
      case '--headless':
        opts.headless = true;
        break;
      case '--no-wait':
        opts.wait = false;
        break;
    }
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const driver = createDriver(opts.browser, {
    port: opts.port,
    headless: opts.headless,
    executablePath: opts.executablePath,
  });

  try {
    console.log(`Launching ${opts.browser} driver via CDP on port ${opts.port}...`);
    await driver.launch();
    await runGoogleStorePixelFlow(driver, opts);

    if (opts.wait && !opts.headless) {
      const rl = readline.createInterface({ input, output });
      await rl.question('\nPress Enter to close the browser...');
      rl.close();
    }
  } finally {
    await driver.close();
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
