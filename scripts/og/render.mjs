// Renders public/og-image.png and public/apple-touch-icon.png. See README, "Link preview and icons".
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const file = (path) => fileURLToPath(new URL(path, import.meta.url));

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await og.goto(new URL('./og-image.html', import.meta.url).href, { waitUntil: 'networkidle' });
  const loaded = await og.evaluate(async () => {
    const fonts = await Promise.all(['500', '700'].map((w) => document.fonts.load(`${w} 40px Tomorrow`)));
    await document.fonts.ready;
    return fonts.every((f) => f.length > 0);
  });
  if (!loaded) throw new Error('The Tomorrow font did not load; check the internet connection.');
  await og.screenshot({ path: file('../../public/og-image.png') });

  const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
  const svg = readFileSync(file('../../public/favicon.svg'), 'utf8');
  await icon.setContent(`<style>body{margin:0}svg{display:block;width:180px;height:180px}</style>${svg}`);
  await icon.screenshot({ path: file('../../public/apple-touch-icon.png') });
} finally {
  await browser.close();
}
