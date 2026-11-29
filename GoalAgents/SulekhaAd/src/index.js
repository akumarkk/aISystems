import { loadAdData } from './adLoader.js';
import {
  fillField,
  findFirstVisible,
  inspectFormFields,
  launchPersistentBrowser,
  promptUser,
} from './browser.js';
import { ROOMMATE_NEED_BLOCKS, SELECTORS, URLS } from './sulekhaselectors.js';

async function openUsLogin(page, promptMessage) {
  console.log(`Opening Sulekha US login: ${URLS.login}`);
  await page.goto(URLS.login, { waitUntil: 'domcontentloaded' });

  const signInBtn = page.locator(SELECTORS.profileLoginButton).first();
  try {
    if (await signInBtn.isVisible({ timeout: 3000 })) {
      await signInBtn.click();
      console.log('[ok] Opened US Sign-In modal (#ussignin)');
    }
  } catch {
    // Modal may already be open or user is already signed in
  }

  await promptUser(promptMessage);
}

async function runLogin(page) {
  await openUsLogin(
    page,
    '\nComplete login in the US Sign-In modal (e.g., "Login with Email? Sign in"), then press Enter here to save session...'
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

  let onStep1 = false;
  try {
    onStep1 = await block.isVisible({ timeout: 2500 });
  } catch {
    onStep1 = false;
  }

  if (!onStep1) return;

  await block.click();
  console.log(`[ok] Selected Roommates option: ${needKey} (${blockSelector})`);

  // Step 1 dynamically loads #Block2/#Block3 sub-options before showing #submitPageStep2
  const continueBtn = page.locator(SELECTORS.step1Continue[0]).first();
  try {
    await continueBtn.waitFor({ state: 'visible', timeout: 3000 });
    await continueBtn.click();
    console.log('[ok] Clicked Step 1 Continue, waiting for Step 2 form...');
  } catch {
    await promptUser(
      '\nSelect your room/property sub-options (Block 2/3) and click Continue in the browser, then press Enter here...'
    );
  }

  await page.locator(SELECTORS.title[0]).waitFor({ state: 'visible', timeout: 20000 });
}

async function navigateToPostAd(page) {
  try {
    await page.goto(URLS.postAd, { waitUntil: 'domcontentloaded' });
  } catch (err) {
    if (!String(err.message).includes('ERR_TOO_MANY_REDIRECTS')) {
      throw err;
    }
    console.log('[warn] Redirect loop detected on postAd; clearing cookies and opening US login...');
    await page.context().clearCookies();
    await openUsLogin(
      page,
      '\nSign in via the US Sign-In modal in the browser, then press Enter to continue to Post Ad...'
    );
    await page.goto(URLS.postAd, { waitUntil: 'domcontentloaded' });
  }
}

async function runPostAd(page) {
  const ad = loadAdData();
  console.log(`Loaded ad.json: "${ad.title}" (${ad.category} / ${ad.city})`);

  // Visit us.sulekha.com first so base domain cookies are active
  await page.goto(URLS.home, { waitUntil: 'domcontentloaded' });
  await navigateToPostAd(page);

  const loginPrompt = await findFirstVisible(page, SELECTORS.loginIndicators);
  if (loginPrompt) {
    await promptUser(
      '\nLogin required. Sign in manually in the browser, then press Enter to continue...'
    );
    await navigateToPostAd(page);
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