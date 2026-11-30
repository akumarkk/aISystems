import { DEFAULTS } from '../config.js';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function runGoogleStorePixelFlow(driver, config = {}) {
  const url = config.url || DEFAULTS.url;
  console.log(`[${driver.name}] Navigating to ${url}`);
  await driver.goto(url);
  await sleep(2000);

  const title = await driver.evaluate('document.title');
  const landedUrl = await driver.currentUrl();
  console.log(`[${driver.name}] Loaded: "${title}" (${landedUrl})`);

  const selections = [
    ['Model', config.model],
    ['Color', config.color],
    ['Storage', config.storage],
    ['Carrier', config.carrier],
  ];

  for (const [label, value] of selections) {
    if (!value) continue;
    const matched = await driver.clickByText(value);
    if (matched) {
      console.log(`[${driver.name}] Selected ${label}: "${matched}"`);
      await sleep(700);
    } else {
      console.log(`[${driver.name}] Option for ${label} ("${value}") not found on page; skipping`);
    }
  }

  for (const cta of ['Add to cart', 'Go to cart', 'View cart']) {
    const clicked = await driver.clickByText(cta, 'button, a[role="button"], a');
    if (clicked) {
      console.log(`[${driver.name}] Clicked "${clicked}"`);
      await sleep(1500);
    }
  }

  if (config.screenshot) {
    await driver.screenshot(config.screenshot);
    console.log(`[${driver.name}] Saved screenshot to ${config.screenshot}`);
  }

  const finalUrl = await driver.currentUrl();
  console.log(`[${driver.name}] Flow paused at ${finalUrl} (review cart/checkout manually).`);
}
