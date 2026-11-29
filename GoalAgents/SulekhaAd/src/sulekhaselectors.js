export const URLS = {
  home: 'https://us.sulekha.com/',
  login: 'https://myaccount.sulekha.com/signin?nexturl=https://mycity.sulekha.com/postanad_roommates',
  postAd: 'https://mycity.sulekha.com/postanad_roommates',
};

export const ROOMMATE_NEED_BLOCKS = {
  'property-offered': '#Block11',
  'room-offered': '#Block12',
  'commercial-offered': '#Block13',
  'property-wanted': '#Block14',
  'room-wanted': '#Block15',
  'short-stay-wanted': '#Block16',
  'short-stay-offered': '#Block17',
};

export const SELECTORS = {
  loggedInIndicator: ['#userlogdetail', '#sulscrname'],
  loginIndicators: [
    'input[type="password"]',
    'input[name*="mobile" i]',
    'input[placeholder*="mobile" i]',
    'button:has-text("Send OTP")',
    'button:has-text("Sign In")',
    'button:has-text("Login")',
  ],

  // Step 1 (postanad_roommates)
  step1Continue: ['#submitPageStep2'],

  // Step 2 (postanad_roommates_ad-details)
  city: ['#ContactAddressCity', 'input[name="ContactAddress"]'],
  zipcode: ['#one-ContactAddressZipCode', 'input[name="Zipcode"]'],
  accommodates: ['#accomodates', 'select[name="accomodates"]'],
  price: ['#expectedrent', 'input[name="expectedrent"]'],
  priceMode: ['#pricemode', 'select[name="pricemode"]'],
  furnishing: ['#furnishingtype', 'select[name="furnishingtype"]'],
  title: ['#profileTitle', 'input[name="profileTitle"]'],
  description: ['#expDesc', 'textarea[name="description"]'],
  contactName: ['#PostingName', 'input[name="contactName"]'],
  contactEmail: ['#PostingEmail', 'input[name="contactEmail"]'],
  submitButton: ['#roommatessubmit2step', 'a:has-text("Continue")'],
};