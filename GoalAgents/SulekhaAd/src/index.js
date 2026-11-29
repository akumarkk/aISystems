import { loadAdData } from './adLoader.js';
import {
  fillField,
  findFirstVisible,
  inspectFormFields,
  launchPersistentBrowser,
  promptUser,
} from './browser.js';
import { ROOMMATE_NEED_BLOCKS, SELECTORS, URLS } from './sulekhaselectors.js';

async function runLogin(page) {
  console.log(`Opening login page: ${URLS.login}`);
  await page.goto(URLS.login, { waitUntil: 'domcontentloaded' });
  await promptUser(
    '\nComplete login (including OTP/CAPTCHA) in the browser, then press Enter here to save session...'
  );
  console.log('Session saved to .pw-profile/');
}

async function runInspect(page) {
  console.log(`Opening Post Ad page: ${URLS.postAd}`);
  await page.goto(URLS.postAd, { waitUntil: 'domcontentloaded' });
  await promptUser(
    '\nIf Sulekha asks you to log in or pick a category first, do that in the browser, then press Enter to inspect fields...'
  );
  await inspectFormFields(page);
}

async function handleStep1IfPresent(page, ad) {
  const needKey = ad.needType || 'room-offered';
  const blockSelector = ROOMMATE_NEED_BLOCKS[needKey] || ROOMMATE_NEED_BLOCKS['room-offered'];
  const block = page.locator(blockSelector).first();

  try {
    if (await block.isVisible({ timeout: 2000 })) {
      await block.click();
      console.log(`[ok] Selected Roommates option: ${needKey} (${blockSelector})`);

      const nextBtn = await findFirstVisible(page, SELECTORS.step1Continue);
      if (nextBtn) {
        await nextBtn.locator.click();
        console.log('[ok] Clicked Step 1 Continue, waiting for Step 2 form...');
        await page.locator(SELECTORS.title[0]).waitFor({ state: 'visible', timeout: 15000 });
      }
    }
  } catch {
    // Already on Step 2 or Step 1 not shown
  }
}

async function runPostAd(page) {
  const ad = loadAdData();
  console.log(`Loaded ad.json: "${ad.title}" (${ad.category} / ${ad.city})`);

  await page.goto(URLS.postAd, { waitUntil: 'domcontentloaded' });

  const loginPrompt = await findFirstVisible(page, SELECTORS.loginIndicators);
  if (loginPrompt) {
    await promptUser(
      '\nLogin required. Sign in manually in the browser, then press Enter to continue...'
    );
    await page.goto(URLS.postAd, { waitUntil: 'domcontentloaded' });
  }

  await handleStep1IfPresent(page, ad);

  await fillField(page, 'city', SELECTORS.city, ad.city);
  await fillField(page, 'zipcode', SELECTORS.zipcode, ad.zipcode);
  await fillField(page, 'accommodates', SELECTORS.accommodates, ad.accommodates);
  await fillField(page, 'price', SELECTORS.price, ad.price);
  await fillField(page, 'priceMode', SELECTORS.priceMode, ad.priceMode);
  await fillField(page, 'furnishing', SELECTORS.furnishing, ad.furnishing);
  await fillField(page, 'title', SELECTORS.title, ad.title);
  await fillField(page, 'description', SELECTORS.description, ad.description);
  await fillField(page, 'contactName', SELECTORS.contactName, ad.contact?.name);

  const answer = await promptUser(
    '\nReview the filled form in the browser (pick Google city suggestion / move-in date / verify phone if needed).\nType "yes" to click Continue & submit, or anything else to cancel: '
  );

  if (answer.toLowerCase() !== 'yes') {
    console.log('Submission cancelled by user. Browser will close.');
    return;
  }

  const submitMatch = await findFirstVisible(page, SELECTORS.submitButton);
  if (!submitMatch) {
    console.log('Could not find submit button automatically. Please click Submit in the browser.');
    await promptUser('Press Enter when done...');
    return;
  }

  await submitMatch.locator.click();
  console.log('Clicked submit! Waiting 5 seconds for confirmation...');
  await page.waitForTimeout(5000);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const { context, page } = await launchPersistentBrowser();

  try {
    if (args.has('--login')) {
      await runLogin(page);
    } else if (args.has('--inspect')) {
      await runInspect(page);
    } else {
      await runPostAd(page);
    }
  } finally {
    await context.close();
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});