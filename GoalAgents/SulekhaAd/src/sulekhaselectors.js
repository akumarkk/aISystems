export const URLS = {
  home: 'https://www.sulekha.com/',
  login: 'https://www.sulekha.com/signin',
  postAd: 'https://www.sulekha.com/post-ad',
};

export const SELECTORS = {
  loginIndicators: [
    'input[type="password"]',
    'input[name*="mobile" i]',
    'input[placeholder*="mobile" i]',
    'button:has-text("Send OTP")',
    'button:has-text("Sign In")',
    'button:has-text("Login")',
  ],
  category: [
    'select[name*="category" i]',
    'input[name*="category" i]',
    'input[placeholder*="category" i]',
    '[aria-label*="category" i]',
  ],
  subCategory: [
    'select[name*="sub" i]',
    'input[name*="sub" i]',
    'input[placeholder*="sub" i]',
  ],
  city: [
    'select[name*="city" i]',
    'input[name*="city" i]',
    'input[placeholder*="city" i]',
    '[aria-label*="city" i]',
  ],
  locality: [
    'input[name*="locality" i]',
    'input[name*="location" i]',
    'input[placeholder*="locality" i]',
    'input[placeholder*="area" i]',
  ],
  title: [
    'input[name*="title" i]',
    'input[id*="title" i]',
    'input[placeholder*="title" i]',
  ],
  description: [
    'textarea[name*="desc" i]',
    'textarea[id*="desc" i]',
    'textarea[placeholder*="description" i]',
    'textarea',
  ],
  price: [
    'input[name*="price" i]',
    'input[name*="amount" i]',
    'input[placeholder*="price" i]',
  ],
  contactName: [
    'input[name*="name" i]',
    'input[placeholder*="your name" i]',
    'input[placeholder*="contact name" i]',
  ],
  contactPhone: [
    'input[type="tel"]',
    'input[name*="phone" i]',
    'input[name*="mobile" i]',
  ],
  contactEmail: [
    'input[type="email"]',
    'input[name*="email" i]',
  ],
  images: ['input[type="file"]'],
  submitButton: [
    'button[type="submit"]',
    'input[type="submit"]',
    'button:has-text("Post Ad")',
    'button:has-text("Post Free Ad")',
    'button:has-text("Submit")',
  ],
};