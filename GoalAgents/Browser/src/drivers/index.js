import { CdpDriver } from './cdpDriver.js';
import { ChromeDriver } from './chromeDriver.js';
import { EdgeDriver } from './edgeDriver.js';
import { FirefoxDriver } from './firefoxDriver.js';

export function createDriver(browserName = 'chrome', options = {}) {
  switch (browserName.toLowerCase()) {
    case 'chrome':
      return new ChromeDriver(options);
    case 'edge':
      return new EdgeDriver(options);
    case 'firefox':
      return new FirefoxDriver(options);
    case 'cdp':
      return new CdpDriver('cdp', options);
    default:
      throw new Error(`Unsupported browser driver "${browserName}". Use: chrome, edge, firefox, or cdp.`);
  }
}
