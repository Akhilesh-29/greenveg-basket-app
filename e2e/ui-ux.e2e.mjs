import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'Galaxy Z Fold Cover', width: 344, height: 882 },
  { name: 'Budget Android', width: 360, height: 800 },
  { name: 'Galaxy Z Flip Unfolded', width: 412, height: 915 },
  { name: 'iPhone 15', width: 393, height: 852 },
  { name: 'Galaxy Z Fold Unfolded', width: 768, height: 1024 },
];

async function assertCleanLayoutAndTypography(page, label) {
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const bodyStyle = getComputedStyle(document.body);
    const bodyFontSize = parseFloat(bodyStyle.fontSize || '0');

    const imgs = Array.from(document.querySelectorAll('img')).filter((img) => {
      const r = img.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.height > 0 &&
        r.bottom > 0 &&
        r.right > 0 &&
        r.top < window.innerHeight &&
        r.left < window.innerWidth
      );
    });
    const brokenImgs = imgs
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => img.getAttribute('src'));

    const headings = Array.from(document.querySelectorAll('h1, h2, h3')).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    const tooSmallHeadings = headings
      .filter((h) => parseFloat(getComputedStyle(h).fontSize || '0') < 12)
      .map((h) => h.textContent?.trim());

    return {
      scrollWidth: doc.scrollWidth,
      innerWidth: window.innerWidth,
      bodyFontSize,
      fontFamily: bodyStyle.fontFamily,
      bgColor: bodyStyle.backgroundColor,
      brokenImgs,
      tooSmallHeadings,
    };
  });

  expect(
    metrics.scrollWidth,
    `[${label}] Horizontal overflow detected (${metrics.scrollWidth} > ${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth);
  expect(metrics.bodyFontSize, `[${label}] Body font size too small`).toBeGreaterThanOrEqual(12);
  expect(metrics.fontFamily, `[${label}] Missing font-family`).toBeTruthy();
  expect(metrics.bgColor, `[${label}] Transparent body background`).not.toBe('rgba(0, 0, 0, 0)');
  expect(metrics.tooSmallHeadings, `[${label}] Headings < 12px`).toEqual([]);
  expect(metrics.brokenImgs, `[${label}] Broken images`).toEqual([]);
}

for (const vp of VIEWPORTS) {
  test(`UI/UX layout, typography, colors & end-to-end flow on ${vp.name} (${vp.width}x${vp.height})`, async ({
    page,
  }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Wait for initial product cards or Add buttons to appear
    const addBtn = page.getByRole('button', { name: /^Add /i }).first();
    await expect(addBtn).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(400);

    // Dismiss optional Phone OTP Login modal if it auto-opens (test its layout first!)
    const loginDialog = page.getByRole('dialog', { name: /Phone OTP Login/i });
    if (await loginDialog.isVisible().catch(() => false)) {
      await assertCleanLayoutAndTypography(page, `${vp.name} - Login Modal`);
      const skipBtn = loginDialog.locator('button').filter({ hasText: /Skip|Guest|Later|Close/i }).first();
      if (await skipBtn.isVisible().catch(() => false)) {
        await skipBtn.click();
      } else {
        await loginDialog.locator('button').first().click();
      }
      await page.waitForTimeout(250);
    }

    await assertCleanLayoutAndTypography(page, `${vp.name} - Home`);

    // 1. Open Product Detail Modal & verify layout
    const firstProductBtn = page.getByRole('button', { name: /Nati Tomatoes 1 kg/i }).first();
    if (await firstProductBtn.isVisible().catch(() => false)) {
      await firstProductBtn.click();
      await page.waitForTimeout(300);
      await assertCleanLayoutAndTypography(page, `${vp.name} - Product Detail`);
      const closeBtn = page.locator('button[aria-label*="Close" i]').first();
      if (await closeBtn.isVisible().catch(() => false)) {
        await closeBtn.click();
      } else {
        await page.keyboard.press('Escape');
      }
      await page.waitForTimeout(200);
    }

    // 2. Add item to basket & open Basket tab
    await addBtn.click();
    const basketNav = page.getByRole('button', { name: /Basket/i }).last();
    await basketNav.click();
    await expect(page.locator('#order-basket')).toBeVisible({ timeout: 5000 });
    await assertCleanLayoutAndTypography(page, `${vp.name} - Basket`);

    // 3. Categories tab
    await page.getByRole('button', { name: /Categories/i }).last().click();
    await page.waitForTimeout(250);
    await assertCleanLayoutAndTypography(page, `${vp.name} - Categories`);

    // 4. Account tab
    await page.getByRole('button', { name: /Account/i }).last().click();
    await page.waitForTimeout(250);
    await assertCleanLayoutAndTypography(page, `${vp.name} - Account`);

    expect(errors, `[${vp.name}] Uncaught page errors`).toEqual([]);
  });
}
