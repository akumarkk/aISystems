import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { chromium } from 'playwright';

const PROFILE_DIR = path.resolve(process.cwd(), '.pw-profile');

export async function launchPersistentBrowser() {
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: false,
    viewport: { width: 1280, height: 850 },
  });
  const page = context.pages()[0] ?? (await context.newPage());
  return { context, page };
}

export async function promptUser(question) {
  const rl = readline.createInterface({ input, output });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

export async function findFirstVisible(page, selectors) {
  for (const selector of selectors) {
    const locator = page.locator(selector).first();
    try {
      if (await locator.isVisible({ timeout: 1200 })) {
        return { locator, selector };
      }
    } catch {
      // Try next fallback selector
    }
  }
  return null;
}

export async function fillField(page, label, selectors, value) {
  if (!value) return false;
  const match = await findFirstVisible(page, selectors);
  if (!match) {
    console.log(`[skip] Could not find field for "${label}"`);
    return false;
  }

  const { locator, selector } = match;
  const tag = await locator.evaluate((el) => el.tagName.toLowerCase());

  if (tag === 'select') {
    try {
      await locator.selectOption({ label: String(value) }, { timeout: 2000 });
    } catch {
      try {
        await locator.selectOption(String(value), { timeout: 2000 });
      } catch {
        console.log(`[skip] Option "${value}" not found in "${label}" (${selector})`);
        return false;
      }
    }
  } else {
    await locator.fill(String(value));
  }

  console.log(`[ok] Filled "${label}" using ${selector}`);
  return true;
}

export async function inspectFormFields(page) {
  const pages = page.context().pages();

  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    console.log(`\n=== Tab ${i + 1}: ${p.url()} ===`);

    for (const frame of p.frames()) {
      try {
        const fields = await frame.evaluate(() => {
          const els = Array.from(
            document.querySelectorAll('input, select, textarea, button')
          );
          return els
            .filter((el) => {
              const style = window.getComputedStyle(el);
              return style.display !== 'none' && style.visibility !== 'hidden';
            })
            .map((el) => ({
              tag: el.tagName.toLowerCase(),
              type: el.getAttribute('type') || '',
              name: el.getAttribute('name') || '',
              id: el.getAttribute('id') || '',
              placeholder: el.getAttribute('placeholder') || '',
              text: (el.textContent || '').trim().slice(0, 40),
            }));
        });

        if (fields.length > 0) {
          console.log(`-- Frame: ${frame.url()}`);
          console.table(fields);
        }
      } catch {
        // Cross-origin frame that hasn't finished loading
      }
    }
  }
}