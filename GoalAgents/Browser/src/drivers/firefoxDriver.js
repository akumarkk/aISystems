import { BROWSER_ENV_VARS, BROWSER_PATHS } from '../config.js';
import { CdpDriver } from './cdpDriver.js';
import { createTempProfileDir, findExecutable, launchBrowserProcess } from './launcher.js';

export class FirefoxDriver extends CdpDriver {
  constructor(options = {}) {
    super('firefox', options);
  }

  async launch() {
    const exe = this.options.executablePath || findExecutable(BROWSER_PATHS.firefox, BROWSER_ENV_VARS.firefox);
    if (!exe) {
      throw new Error('Mozilla Firefox not found. Set FIREFOX_PATH or pass --exe <path-to-firefox.exe>.');
    }
    console.log(`[firefox] Using binary: ${exe}`);

    const profileDir = this.options.userDataDir || createTempProfileDir('cdp-firefox-');
    const args = [
      `--remote-debugging-port=${this.port}`,
      '-profile',
      profileDir,
      '-no-remote',
      ...(this.options.headless ? ['-headless'] : []),
      'about:blank',
    ];

    this.process = launchBrowserProcess(exe, args);
    try {
      await this.connectToPort(this.port);
    } catch (err) {
      throw new Error(
        `Firefox failed to expose CDP on port ${this.port} (${err.message}). ` +
          'Note: newer Firefox builds deprecate CDP in favor of WebDriver BiDi.'
      );
    }
  }
}
