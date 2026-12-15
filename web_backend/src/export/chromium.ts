import { Logger } from '@nestjs/common';
import type { Browser } from 'puppeteer-core';
import {
  PDF_MAX_CONCURRENT_PAGES,
  PDF_RENDER_TIMEOUT_MS,
} from './export.types';

const logger = new Logger('ExportChromium');

let browserPromise: Promise<Browser> | null = null;
let activeRenders = 0;
const waitQueue: Array<() => void> = [];

async function launchBrowser(): Promise<Browser> {
  const puppeteer = await import('puppeteer-core');
  const executablePath =
    process.env.CHROMIUM_PATH ||
    process.env.PUPPETEER_EXECUTABLE_PATH ||
    '/usr/bin/chromium';
  logger.log(`Launching Chromium at ${executablePath}`);
  return puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
}

export async function getSharedBrowser(): Promise<Browser> {
  if (!browserPromise) {
    browserPromise = launchBrowser();
  }
  return browserPromise;
}

export async function resetBrowserForTests(): Promise<void> {
  if (browserPromise) {
    try {
      const b = await browserPromise;
      await b.close();
    } catch {
      /* ignore */
    }
  }
  browserPromise = null;
  activeRenders = 0;
  waitQueue.length = 0;
}

function acquireRenderSlot(): Promise<void> {
  if (activeRenders < PDF_MAX_CONCURRENT_PAGES) {
    activeRenders += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    waitQueue.push(() => {
      activeRenders += 1;
      resolve();
    });
  });
}

function releaseRenderSlot(): void {
  activeRenders = Math.max(0, activeRenders - 1);
  const next = waitQueue.shift();
  if (next) {
    next();
  }
}

export async function withPdfPage<T>(
  fn: (page: import('puppeteer-core').Page) => Promise<T>,
): Promise<T> {
  await acquireRenderSlot();
  const browser = await getSharedBrowser();
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(PDF_RENDER_TIMEOUT_MS);
    return await fn(page);
  } finally {
    try {
      await page.close();
    } catch {
      /* ignore */
    }
    releaseRenderSlot();
  }
}