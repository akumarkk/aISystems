import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { CACHE_DIRS, CHROME_FOR_TESTING_PATHS } from '../config.js';

export function findExecutable(candidates, envVar) {
  const envVars = Array.isArray(envVar) ? envVar : envVar ? [envVar] : [];
  for (const name of envVars) {
    if (process.env[name] && fs.existsSync(process.env[name])) {
      return process.env[name];
    }
  }
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function findChromeForTesting() {
  const results = [...CHROME_FOR_TESTING_PATHS];

  if (fs.existsSync(CACHE_DIRS.playwright)) {
    const entries = fs.readdirSync(CACHE_DIRS.playwright, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name.startsWith('chromium'))
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const dir of entries) {
      results.push(
        path.join(CACHE_DIRS.playwright, dir, 'chrome-win64', 'chrome.exe'),
        path.join(CACHE_DIRS.playwright, dir, 'chrome-win', 'chrome.exe'),
      );
    }
  }

  if (fs.existsSync(CACHE_DIRS.puppeteerChrome)) {
    const entries = fs.readdirSync(CACHE_DIRS.puppeteerChrome, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort()
      .reverse();
    for (const dir of entries) {
      results.push(
        path.join(CACHE_DIRS.puppeteerChrome, dir, 'chrome-win64', 'chrome.exe'),
        path.join(CACHE_DIRS.puppeteerChrome, dir, 'chrome-win', 'chrome.exe'),
      );
    }
  }

  return results;
}

export function launchBrowserProcess(executablePath, args) {
  return spawn(executablePath, args, {
    stdio: 'ignore',
    detached: false,
  });
}

export function createTempProfileDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}
