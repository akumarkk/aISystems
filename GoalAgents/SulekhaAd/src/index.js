import { loadAdData } from './adLoader.js';
import {
  fillField,
  findFirstVisible,
  inspectFormFields,
  launchPersistentBrowser,
  promptUser,
} from './browser.js';
import { SELECTORS, URLS } from './selectors.js';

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

  await fillField(page, 'category', SELECTORS.category, ad.category);
  await fillField(page, 'subCategory', SELECTORS.subCategory, ad.subCategory);
  await fillField(page, 'city', SELECTORS.city, ad.city);
  await fillField(page, 'locality', SELECTORS.locality, ad.locality);
  await fillField(page, 'title', SELECTORS.title, ad.title);
  await fillField(page, 'description', SELECTORS.description, ad.description);
  await fillField(page, 'price', SELECTORS.price, ad.price);
  await fillField(page, 'contactName', SELECTORS.contactName, ad.contact?.name);
  await fillField(page, 'contactPhone', SELECTORS.contactPhone, ad.contact?.phone);
  await fillField(page, 'contactEmail', SELECTORS.contactEmail, ad.contact?.email);

  if (ad.images.length > 0) {
    const fileInput = page.locator(SELECTORS.images[0]).first();
    if ((await fileInput.count()) > 0) {
      await fileInput.setInputFiles(ad.images);
      console.log(`[ok] Uploaded ${ad.images.length} image(s)`);
    } else {
      console.log('[skip] Could not find image upload input');
    }
  }

  const answer = await promptUser(
    '\nReview the filled form in the browser. Type "yes" to submit, or anything else to cancel: '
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