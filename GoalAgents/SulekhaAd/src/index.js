import { loadAdData } from './adLoader.js';
import {
  fillField,
  findFirstVisible,
  inspectFormFields,
  launchPersistentBrowser,
  promptUser,
} from './browser.js';
import { ROOMMATE_STEP1_DEFAULTS, SELECTORS, URLS } from './sulekhaselectors.js';

async function openUsLogin(page, promptMessage) {
  console.log(`Opening Sulekha US login: ${URLS.login}`);
  await page.goto(URLS.login, { waitUntil: 'domcontentloaded' });

  const profileLink = page.getByRole('link', { name: 'Profile', exact: true });
  try {
    if (await profileLink.isVisible({ timeout: 3000 })) {
      await profileLink.click();
      console.log('[ok] Opened US Sign-In modal (Profile)');
    }
  } catch {
    // Modal may already be open or user is already signed in
  }

  await promptUser(promptMessage);
}

async function hasSavedSession(page) {
  const cookies = await page.context().cookies('https://us.sulekha.com');
  const hasAuthCookie = cookies.some((c) =>
    /user|auth|token|sul|login|session/i.test(c.name) && c.value
  );
  if (hasAuthCookie) return true;
  return Boolean(await findFirstVisible(page, SELECTORS.loggedInIndicator));
}

async function runLogin(page) {
  await openUsLogin(
    page,
    '\nComplete login (Password or OTP) in the Sign-In modal, then press Enter here to save session...'
  );
  await page.context().storageState({ path: 'auth.json' });
  console.log('Session saved to .pw-profile/ and auth.json');
}

async function runInspect(page) {
  console.log(`Opening Post Ad page: ${URLS.home}`);
  await page.goto(URLS.home, { waitUntil: 'domcontentloaded' });
  await promptUser(
    '\nNavigate to the form you want to inspect in the browser, then press Enter...'
  );
  await inspectFormFields(page);
}

async function navigateFromHomeToRoommates(page) {
  await page.goto(URLS.home, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  // Reuse existing .pw-profile/ cookies/session; only prompt for login if none found
  const loggedIn = await hasSavedSession(page);
  if (!loggedIn) {
    const profileLink = page.getByRole('link', { name: 'Profile', exact: true });
    if (await profileLink.isVisible({ timeout: 2000 }).catch(() => false)) {
      await profileLink.click();
      await promptUser(
        '\nSign in via the Profile modal in the browser, then press Enter to continue...'
      );
      await page.context().storageState({ path: 'auth.json' });
    }
  } else {
    console.log('[ok] Reusing saved Sulekha session from .pw-profile/');
  }

  const postNeedLink = page.locator('a[href="https://us.sulekha.com/postad"]').first();
  await postNeedLink.waitFor({ state: 'visible', timeout: 10000 });
  await postNeedLink.click();
  console.log('[ok] Clicked "Post your Need"');

  const roommatesLink = page.getByRole('link', { name: 'Post your Room/House listing' });
  await roommatesLink.waitFor({ state: 'visible', timeout: 10000 });
  await roommatesLink.click();
  console.log('[ok] Clicked "Post your Room/House listing"');
}

async function handleStep1(page, ad) {
  const needText = ad.needText || ROOMMATE_STEP1_DEFAULTS.needText;
  const roomTypeText = ad.roomTypeText || ROOMMATE_STEP1_DEFAULTS.roomTypeText;
  const postedByText = ad.postedByText || ROOMMATE_STEP1_DEFAULTS.postedByText;

  const needLink = page.getByRole('link', { name: needText });
  await needLink.waitFor({ state: 'visible', timeout: 15000 });
  await needLink.click();
  console.log(`[ok] Selected Block 1: "${needText}"`);

  const roomTypeLink = page.getByRole('link', { name: roomTypeText });
  await roomTypeLink.waitFor({ state: 'visible', timeout: 10000 });
  await roomTypeLink.click();
  console.log(`[ok] Selected Block 2: "${roomTypeText}"`);

  const postedByLink = page.getByRole('link', { name: postedByText });
  await postedByLink.waitFor({ state: 'visible', timeout: 10000 });
  await postedByLink.click();
  console.log(`[ok] Selected Block 3: "${postedByText}"`);

  const continueLink = page.getByRole('link', { name: 'Continue' });
  await continueLink.waitFor({ state: 'visible', timeout: 10000 });
  await continueLink.click();
  console.log('[ok] Clicked Step 1 Continue, waiting for Step 2 form...');

  await page.locator(SELECTORS.title[0]).waitFor({ state: 'visible', timeout: 20000 });
}

async function runPostAd(page) {
  const ad = loadAdData();
  console.log(`Loaded ad.json: "${ad.title}" (${ad.category} / ${ad.city})`);

  await navigateFromHomeToRoommates(page);
  await handleStep1(page, ad);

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
  console.log('Clicked Continue/Submit!');
  await promptUser(
    '\nCheck the browser for confirmation, any validation errors, or a final Step 3 (e.g. Free Ad / Publish), then press Enter to close...'
  );
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const { context, page } = await launchPersistentBrowser();

  try {
    if (args.has('--login')) {
      await runLogin(page);
    } else if (args.has('--inspect')) {
      await runInspect(page);
    } else if (args.has('--record')) {
      await page.goto(URLS.home, { waitUntil: 'domcontentloaded' });
      await page.pause();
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