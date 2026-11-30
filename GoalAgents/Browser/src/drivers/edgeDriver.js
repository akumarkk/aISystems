import { BROWSER_ENV_VARS, BROWSER_PATHS } from '../config.js';
import { CdpDriver } from './cdpDriver.js';
import { createTempProfileDir, findExecutable, launchBrowserProcess } from './launcher.js';

export class EdgeDriver extends CdpDriver {
  constructor(options = {}) {
    super('edge', options);
  }

  async launch() {
    const exe = this.options.executablePath || findExecutable(BROWSER_PATHS.edge, BROWSER_ENV_VARS.edge);
    if (!exe) {
      throw new Error('Microsoft Edge not found. Set EDGE_PATH or pass --exe <path-to-msedge.exe>.');
    }
    console.log(`[edge] Using binary: ${exe}`);

    const userDataDir = this.options.userDataDir || createTempProfileDir('cdp-edge-');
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
