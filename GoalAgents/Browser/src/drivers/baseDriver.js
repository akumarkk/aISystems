export class BaseDriver {
  constructor(name, options = {}) {
    this.name = name;
    this.options = options;
  }

  async launch() {
    throw new Error(`${this.name}: launch() not implemented`);
  }

  async goto(_url) {
    throw new Error(`${this.name}: goto() not implemented`);
  }

  async evaluate(_expression) {
    throw new Error(`${this.name}: evaluate() not implemented`);
  }

  async waitForSelector(_selector, _timeoutMs = 15000) {
    throw new Error(`${this.name}: waitForSelector() not implemented`);
  }

  async click(_selector) {
    throw new Error(`${this.name}: click() not implemented`);
  }

  async clickByText(_text, _tagSelector = 'button, a, [role="button"], [role="radio"], label') {
    throw new Error(`${this.name}: clickByText() not implemented`);
  }

  async fill(_selector, _value) {
    throw new Error(`${this.name}: fill() not implemented`);
  }

  async getText(_selector) {
    throw new Error(`${this.name}: getText() not implemented`);
  }

  async currentUrl() {
    throw new Error(`${this.name}: currentUrl() not implemented`);
  }

  async screenshot(_filePath) {
    throw new Error(`${this.name}: screenshot() not implemented`);
  }

  async close() {
    throw new Error(`${this.name}: close() not implemented`);
  }
}
