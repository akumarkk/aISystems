import { BROWSER_ENV_VARS, BROWSER_PATHS } from '../config.js';
import { CdpDriver } from './cdpDriver.js';
import { createTempProfileDir, findChromeForTesting, findExecutable, launchBrowserProcess } from './launcher.js';

export class ChromeDriver extends CdpDriver {
  constructor(options = {}) {
    super('chrome', options);
  }

  async launch() {
    const candidates = [...findChromeForTesting(), ...BROWSER_PATHS.chrome];
    const exe = this.options.executablePath || findExecutable(candidates, BROWSER_ENV_VARS.chrome);
    if (!exe) {
      throw new Error(
        'Chrome for Testing / Chrome not found. Install via Playwright/Puppeteer, set CHROME_FOR_TESTING_PATH, or pass --exe <path>.'
      );
    }
    console.log(`[chrome] Using binary: ${exe}`);

    const userDataDir = this.options.userDataDir || createTempProfileDir('cdp-chrome-');
    const args = [
      `--remote-debugging-port=${this.port}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      ...(this.options.headless ? ['--headless=new'] : []),
      'about:blank',
    ];

    this.process = launchBrowserProcess(exe, args);
    await this.connectToPort(this.port);
  }
}
