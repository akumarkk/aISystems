import fs from 'node:fs/promises';
import { BaseDriver } from './baseDriver.js';
import { CdpClient } from '../cdp/client.js';

export class CdpDriver extends BaseDriver {
  constructor(name, options = {}) {
    super(name, options);
    this.port = options.port ?? 9222;
    this.cdp = null;
    this.process = null;
  }

  async connectToPort(port = this.port) {
    const wsUrl = await CdpClient.discoverPageTarget(port);
    this.cdp = new CdpClient(wsUrl);
    await this.cdp.connect();
    await this.cdp.send('Page.enable');
    await this.cdp.send('Runtime.enable');
    await this.cdp.send('Page.bringToFront').catch(() => {});
    return wsUrl;
  }

  async bringToFront() {
    await this.cdp.send('Page.bringToFront');
  }

  async launch() {
    await this.connectToPort(this.port);
  }

  async goto(url, timeoutMs = 30000) {
    const loaded = new Promise((resolve) => {
      const off = this.cdp.on('Page.loadEventFired', () => {
        off();
        resolve();
      });
      setTimeout(() => {
        off();
        resolve();
      }, timeoutMs);
    });

    await this.cdp.send('Page.navigate', { url });
    await loaded;
  }

  async evaluate(expression) {
    const res = await this.cdp.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
      throw new Error(`Runtime.evaluate error: ${desc}`);
    }
    return res.result?.value;
  }

  async waitForSelector(selector, timeoutMs = 15000) {
    const deadline = Date.now() + timeoutMs;
    const expr = `(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    })()`;

    while (Date.now() < deadline) {
      if (await this.evaluate(expr)) return true;
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error(`Timed out waiting for selector: ${selector}`);
  }

  async click(selector) {
    await this.waitForSelector(selector);
    const clicked = await this.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      el.click();
      return true;
    })()`);
    if (!clicked) throw new Error(`Could not click selector: ${selector}`);
  }

  async clickByText(text, tagSelector = 'button, a, [role="button"], [role="radio"], label, div[role="option"], span') {
    const clicked = await this.evaluate(`(() => {
      const target = ${JSON.stringify(text)}.trim().toLowerCase();
      const candidates = [...document.querySelectorAll(${JSON.stringify(tagSelector)})];
      const match = candidates.find((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        const txt = (el.innerText || el.textContent || el.getAttribute('aria-label') || '').trim().toLowerCase();
        return txt === target || txt.includes(target);
      });
      if (!match) return null;
      match.scrollIntoView({ block: 'center', inline: 'center' });
      match.click();
      return (match.innerText || match.textContent || match.getAttribute('aria-label') || '').trim();
    })()`);
    return clicked;
  }

  async fill(selector, value) {
    await this.waitForSelector(selector);
    await this.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) throw new Error('Element not found');
      el.focus();
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(el, ${JSON.stringify(value)});
      else el.value = ${JSON.stringify(value)};
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
  }

  async getText(selector) {
    return this.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      return el ? (el.innerText || el.textContent || '').trim() : null;
    })()`);
  }

  async currentUrl() {
    return this.evaluate('window.location.href');
  }

  async screenshot(filePath) {
    const { data } = await this.cdp.send('Page.captureScreenshot', { format: 'png' });
    await fs.writeFile(filePath, Buffer.from(data, 'base64'));
    return filePath;
  }

  async close() {
    if (this.cdp) {
      await this.cdp.close().catch(() => {});
      this.cdp = null;
    }
    if (this.process && !this.process.killed) {
      this.process.kill();
      this.process = null;
    }
  }
}
