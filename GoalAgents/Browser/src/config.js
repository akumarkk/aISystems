import os from 'node:os';
import path from 'node:path';

const PROGRAM_FILES = process.env['PROGRAMFILES'] || 'C:\\Program Files';
const PROGRAM_FILES_X86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
const LOCAL_APP_DATA = process.env['LOCALAPPDATA'] || '';
const USER_PROFILE = process.env['USERPROFILE'] || os.homedir();

export const DEFAULTS = {
  browser: 'chrome',
  port: 9222,
  url: 'https://store.google.com/config/pixel_11_pro?hl=en-US',
  cdpLogFile: process.env.CDP_LOG_FILE || 'cdp-wire.log',
  cdpLogConsole: process.env.CDP_LOG === '1',
};

export const BROWSER_ENV_VARS = {
  chrome: ['CHROME_FOR_TESTING_PATH', 'CHROME_PATH'],
  edge: ['EDGE_PATH'],
  firefox: ['FIREFOX_PATH'],
};

export const CHROME_FOR_TESTING_PATHS = [
  path.join(LOCAL_APP_DATA, 'Google\\Chrome for Testing\\Application\\chrome.exe'),
  path.join(PROGRAM_FILES, 'Google\\Chrome for Testing\\Application\\chrome.exe'),
];

export const CACHE_DIRS = {
  playwright: path.join(LOCAL_APP_DATA, 'ms-playwright'),
  puppeteerChrome: path.join(USER_PROFILE, '.cache', 'puppeteer', 'chrome'),
};

export const BROWSER_PATHS = {
  chrome: [
    path.join(PROGRAM_FILES, 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(PROGRAM_FILES_X86, 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(LOCAL_APP_DATA, 'Google\\Chrome\\Application\\chrome.exe'),
  ],
  edge: [
    path.join(PROGRAM_FILES_X86, 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(PROGRAM_FILES, 'Microsoft\\Edge\\Application\\msedge.exe'),
    path.join(LOCAL_APP_DATA, 'Microsoft\\Edge\\Application\\msedge.exe'),
  ],
  firefox: [
    path.join(PROGRAM_FILES, 'Mozilla Firefox\\firefox.exe'),
    path.join(PROGRAM_FILES_X86, 'Mozilla Firefox\\firefox.exe'),
    path.join(LOCAL_APP_DATA, 'Mozilla Firefox\\firefox.exe'),
  ],
};
