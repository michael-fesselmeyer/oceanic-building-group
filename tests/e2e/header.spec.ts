import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

// The header is a solid white bar on every page, with the full logo small at its left.

/** The painted color of an element's property as [r, g, b, a], whatever notation CSS returns. */
async function paint(page: Page, selector: string, property: 'color' | 'backgroundColor') {
  return page
    .locator(selector)
    .first()
    .evaluate((el, prop) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(el)[prop as 'color'];
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data);
    }, property);
}

const isDark = ([r, g, b]: number[]) => r < 60 && g < 80 && b < 120;

test.describe('header', () => {
  for (const path of ['/', '/privacy/']) {
    test(`is solid white at the top of ${path} and keeps the page below it`, async ({ page }) => {
      await page.goto(path);
      expect((await paint(page, '.site-header', 'backgroundColor'))[3]).toBeGreaterThanOrEqual(230);
      expect(isDark(await paint(page, '.home-link', 'color'))).toBe(true);
      // It stays in the flow, so the heading starts below it instead of underneath.
      const position = await page
        .locator('.site-header')
        .evaluate((el) => getComputedStyle(el).position);
      expect(position).toBe('sticky');
      await expect(page.locator('.home-link img')).toHaveAttribute('alt', 'Oceanic Building Group');
    });
  }
});

test.describe('current page marker', () => {
  test('marks nothing in the main navigation on the home page', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.site-nav [aria-current]')).toHaveCount(0);
    await expect(page.locator('.home-link')).toHaveAttribute('aria-current', 'page');
  });

  test('marks only the link of the page being shown, wherever the page exists', async ({
    page,
    request,
  }) => {
    await page.goto('/');
    const hrefs = await page
      .locator('.site-nav li a')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
    expect(hrefs.length).toBeGreaterThan(0);

    for (const href of hrefs) {
      if (!(await request.get(href)).ok()) continue; // not built yet
      await page.goto(href);
      const marked = page.locator('.site-nav [aria-current]');
      await expect(marked).toHaveCount(1);
      await expect(marked).toHaveAttribute('href', href);
      await expect(marked).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('.home-link')).not.toHaveAttribute('aria-current', /.+/);
      // Not color alone: the marked link carries a thicker underline than the others.
      const thickness = (selector: string) =>
        page
          .locator(selector)
          .first()
          .evaluate((el) => getComputedStyle(el).textDecorationThickness);
      expect(await thickness('.site-nav [aria-current]')).not.toBe(
        await thickness('.site-nav li a:not([aria-current])'),
      );
    }
  });
});

test.describe('phone menu', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(!testInfo.project.use.isMobile, 'the menu button only shows on small screens');
    await page.goto('/');
  });

  test('opens, closes on Escape and on a tap outside, and reads well', async ({ page }) => {
    const menu = page.getByRole('navigation', { name: 'Main' });
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(menu).toBeVisible();

    expect((await paint(page, '.site-header', 'backgroundColor'))[3]).toBeGreaterThanOrEqual(230);
    expect(isDark(await paint(page, '.menu-button', 'color'))).toBe(true);
    expect(isDark(await paint(page, '.site-nav li a', 'color'))).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();

    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(menu).toBeVisible();
    await page.mouse.click(400, 600);
    await expect(menu).toBeHidden();
  });
});

test.describe('phone menu without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('still opens and closes', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.use.isMobile, 'the menu button only shows on small screens');
    await page.goto('/');
    const menu = page.getByRole('navigation', { name: 'Main' });
    await expect(menu).toBeHidden();
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });
});

test.describe('phone menu without popover support', () => {
  // Older browsers (Safari before 17) know neither the popover attribute nor :popover-open, so
  // they drop every rule behind `@supports selector(:popover-open)`. Recreate that here: remove
  // the attribute and those rules (and the scroll-timeline ones, which such browsers lack too).
  test('shows every link under the logo, with no dead Menu button', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.use.isMobile, 'the menu button only shows on small screens');
    await page.goto('/');
    const removed = await page.evaluate(() => {
      document.querySelector('#site-menu')!.removeAttribute('popover');
      let count = 0;
      const strip = (list: CSSRuleList) => {
        for (let i = list.length - 1; i >= 0; i--) {
          const rule = list[i];
          if (
            rule instanceof CSSSupportsRule &&
            /popover-open|animation-timeline|view-timeline/.test(rule.conditionText)
          ) {
            const parent = rule.parentRule as CSSGroupingRule | null;
            if (parent) parent.deleteRule(i);
            else rule.parentStyleSheet!.deleteRule(i);
            count++;
          } else if ('cssRules' in rule) {
            strip((rule as CSSGroupingRule).cssRules);
          }
        }
      };
      for (const sheet of Array.from(document.styleSheets)) strip(sheet.cssRules);
      return count;
    });
    expect(removed).toBeGreaterThan(0);

    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    const nav = page.getByRole('navigation', { name: 'Main' });
    for (const link of await nav.getByRole('link').all()) await expect(link).toBeInViewport();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('header widths', () => {
  test('fits every width in one line, with the menu from 1100px down', async ({
    page,
  }, testInfo) => {
    test.skip(Boolean(testInfo.project.use.isMobile), 'resizes a desktop window');
    await page.goto('/process/');
    for (const width of [801, 860, 960, 1024, 1100, 1101, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const state = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        menu: getComputedStyle(document.querySelector('.menu-button')!).display !== 'none',
        // A link taller than one line of text has wrapped.
        wrapped: [...document.querySelectorAll<HTMLElement>('.site-nav li a')].some(
          (a) => a.offsetHeight > 0 && a.getClientRects().length > 1,
        ),
      }));
      expect(state.overflow, `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
      expect(state.menu, `menu button at ${width}px`).toBe(width <= 1100);
      expect(state.wrapped, `wrapped link at ${width}px`).toBe(false);
    }
  });
});
