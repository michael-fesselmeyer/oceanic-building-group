import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// The home page opens on a slideshow: the newest photographs, then the published projects' covers. The cases the real
// content does not have (a single photograph, testimonials, empty collections) are checked on
// the style guide's copies of the same sections.

const SLIDE_INTERVAL = 7000;

test.describe('home page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('has one main heading and a descriptive title', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page).toHaveTitle(/Oceanic Building Group/);
  });

  test('opens with a slideshow of finished homes, with nothing written over it', async ({
    page,
  }) => {
    const hero = page.locator('main > :first-child');
    await expect(hero).toHaveClass(/hero/);
    await expect(hero.getByRole('heading')).toHaveCount(0);
    await expect(hero.getByRole('link')).toHaveCount(0);

    const slides = hero.locator('[data-slide]');
    expect(await slides.count()).toBeGreaterThan(1);

    const panels = await slides.evaluateAll((items) =>
      items.map((item) => item.querySelectorAll('img').length),
    );
    panels.forEach((count) => expect(count).toBeGreaterThanOrEqual(1));
    panels.forEach((count) => expect(count).toBeLessThanOrEqual(2));

    const first = slides.first().locator('img').first();
    await expect(first).toHaveAttribute('loading', 'eager');
    await expect(first).toHaveAttribute('fetchpriority', 'high');
    const alts = await hero
      .locator('[data-slide] img')
      .evaluateAll((images) => images.map((img) => img.getAttribute('alt') ?? ''));
    alts.forEach((alt) => expect(alt.trim().length).toBeGreaterThanOrEqual(10));
    for (const slide of (await slides.all()).slice(1)) {
      await expect(slide).toHaveAttribute('aria-hidden', 'true');
    }
    const lazy = await hero
      .locator('[data-slide] img')
      .evaluateAll((images) => images.slice(1).map((img) => img.getAttribute('loading')));
    lazy.forEach((value) => expect(value).toBe('lazy'));
  });

  test('serves each photograph whole, at its own proportions', async ({ page }) => {
    const photo = page.locator('.hero [data-slide] img').first();
    await expect(photo).toHaveJSProperty('complete', true);
    // decode() settles once the chosen source is loaded, so its own size can be read.
    const shape = await photo.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return img.naturalWidth / img.naturalHeight;
    });
    // One photograph per slide fills the frame, so it is served uncropped: the project photographs
    // are all landscape.
    expect(shape).toBeGreaterThan(1);
  });

  test('on a phone, keeps most of each photograph and the headline on the first screen', async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.use.isMobile, 'phones only');
    const hero = (await page.locator('.hero').boundingBox())!;
    expect(hero.height).toBeLessThanOrEqual(hero.width + 1);
    const headline = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
    expect(headline.y).toBeLessThan(page.viewportSize()!.height);
  });

  test('shows photographs of the work beside the services, inside their links', async ({
    page,
  }) => {
    const rows = page.locator('.home-services li.has-photo');
    expect(await rows.count()).toBeGreaterThan(0);
    const row = rows.first();
    const href = await row.getByRole('link').getAttribute('href');
    await row.scrollIntoViewIfNeeded();
    await expect(row.locator('img')).toBeVisible();
    const photo = (await row.locator('img').boundingBox())!;
    await page.mouse.click(photo.x + photo.width / 2, photo.y + photo.height / 2);
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });

  test('puts the headline, the call to action and links into the work below it', async ({
    page,
  }) => {
    const intro = page.locator('main > :nth-child(2)');
    await expect(intro.getByRole('heading', { level: 1 })).toContainText('Jupiter');
    await expect(intro.getByRole('link', { name: 'Start a Project' })).toHaveAttribute(
      'href',
      '/contact/',
    );
    await expect(intro.getByRole('link', { name: 'See our projects' })).toHaveAttribute(
      'href',
      '/portfolio/',
    );
    const work = intro.getByRole('navigation', { name: 'Our work' }).getByRole('link');
    expect(await work.count()).toBeGreaterThan(1);
    for (const href of await work.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    )) {
      expect(href).toMatch(/^\/portfolio\//);
      expect((await page.request.get(href!)).status()).toBe(200);
    }
  });

  test('lists no individual projects on the page', async ({ page }) => {
    const projectLinks = await page
      .locator('main a[href^="/portfolio/"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    projectLinks.forEach((href) =>
      expect(href).toMatch(/^\/portfolio\/(custom-homes\/|renovations\/|commercial\/)?$/),
    );
  });

  test('loads every image below the hero lazily', async ({ page }) => {
    const loading = await page
      .locator('main img')
      .evaluateAll((images) =>
        images.filter((img) => !img.closest('.hero')).map((img) => img.getAttribute('loading')),
      );
    loading.forEach((value) => expect(value).toBe('lazy'));
  });

  test('lists every service line, each linking to its page', async ({ page }) => {
    const section = page.locator('.home-services');
    const links = section.getByRole('listitem').getByRole('link');
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      const href = await link.getAttribute('href');
      expect(href).toMatch(/^\/services\/[^/]+\/$/);
      expect((await page.request.get(href!)).status()).toBe(200);
    }
    await expect(section.getByRole('link', { name: 'All services' })).toHaveAttribute(
      'href',
      '/services/',
    );
  });

  test('ends with the contact band, right above the footer', async ({ page }) => {
    const band = page.locator('main > :last-child');
    await expect(band).toHaveClass(/contact-band/);
    await expect(band.getByRole('link', { name: 'Start a Project' })).toHaveAttribute(
      'href',
      '/contact/',
    );
    const gap = await page.evaluate(
      () =>
        document.querySelector('.site-footer')!.getBoundingClientRect().top -
        document.querySelector('.contact-band')!.getBoundingClientRect().bottom,
    );
    expect(Math.abs(gap)).toBeLessThan(1);
  });

  test('keeps its headings in order', async ({ page }) => {
    const levels = await page
      .locator('main :is(h1, h2, h3, h4)')
      .evaluateAll((headings) => headings.map((h) => Number(h.tagName[1])));
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, i) => expect(level).toBeLessThanOrEqual(levels[i] + 1));
  });

  test('has no accessibility violations', async ({ page }) => {
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test('never scrolls sideways', async ({ page }) => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('offers the navigation in a form that fits the screen', async ({ page }, testInfo) => {
    const menuButton = page.getByRole('button', { name: 'Menu' });
    const portfolioLink = page.getByRole('navigation', { name: 'Main' }).getByRole('link', {
      name: 'Portfolio',
    });

    if (testInfo.project.use.isMobile) {
      await expect(portfolioLink).toBeHidden();
      await menuButton.click();
      await expect(portfolioLink).toBeVisible();
    } else {
      await expect(menuButton).toBeHidden();
      await expect(portfolioLink).toBeVisible();
    }
  });
});

test.describe('home page sections with other content', () => {
  test('with nothing to show: the navy hero, the introduction and the contact band only', async ({
    page,
  }) => {
    await page.goto('/style-guide/home/none/');
    const hero = page.locator('main > :first-child');
    await expect(hero).toHaveClass(/no-photo/);
    await expect(hero.locator('img, button')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Start a Project' }).first()).toBeVisible();
    for (const section of ['.home-services', '.home-testimonials']) {
      await expect(page.locator(section)).toHaveCount(0);
    }
    await expect(page.locator('main > *')).toHaveCount(3);
    await expect(page.locator('main > :last-child')).toHaveClass(/contact-band/);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test('with one photograph: no slideshow controls', async ({ page }) => {
    await page.goto('/style-guide/home/one/');
    await expect(page.locator('.hero [data-slide]')).toHaveCount(1);
    await expect(page.locator('.hero [data-pause]')).toHaveCount(0);
  });

  test('with one testimonial: a single large quote', async ({ page }) => {
    await page.goto('/style-guide/home/one/');
    const section = page.locator('.home-testimonials');
    await expect(section.locator('blockquote')).toHaveCount(1);
    await expect(section.locator('.more')).toHaveCount(0);
  });

  test('with three testimonials: one large and two smaller, naming the project', async ({
    page,
  }) => {
    await page.goto('/style-guide/home/');
    const section = page.locator('.home-testimonials');
    await expect(section.getByRole('heading', { level: 2 })).toBeVisible();
    await expect(section.locator('blockquote')).toHaveCount(3);
    await expect(section.locator('figcaption').first()).toContainText(
      'Example Riverfront Residence',
    );
  });

  test('with every section filled: nothing overflows and no accessibility issues', async ({
    page,
  }) => {
    await page.goto('/style-guide/home/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
});

test.describe('home slideshow', () => {
  test('moves to the next photograph on its own, and stops when paused', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    const slides = page.locator('.hero [data-slide]');
    const current = () =>
      slides.evaluateAll((items) =>
        items.findIndex((item) => item.classList.contains('is-current')),
      );
    expect(await current()).toBe(0);

    await page.clock.runFor(SLIDE_INTERVAL + 100);
    expect(await current()).toBe(1);
    await expect(slides.nth(1)).not.toHaveAttribute('aria-hidden', /.+/);
    await expect(slides.first()).toHaveAttribute('aria-hidden', 'true');

    const pause = page.getByRole('button', { name: 'Pause slideshow' });
    await pause.click();
    await expect(page.getByRole('button', { name: 'Play slideshow' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.clock.runFor(SLIDE_INTERVAL * 3);
    expect(await current()).toBe(1);
  });

  test('opens with the newest photographs, then the projects', async ({ page }) => {
    await page.goto('/');
    const ids = await page
      .locator('.hero [data-slide]')
      .evaluateAll((items) => items.map((item) => item.getAttribute('data-slide')));
    expect(ids[0]).toMatch(/^house-/);
    const firstProject = ids.findIndex((id) => !id!.startsWith('house-'));
    expect(firstProject).toBeGreaterThan(0);
    ids.slice(firstProject).forEach((id) => expect(id).not.toMatch(/^house-/));
  });

  test('lays out only the slide showing, the next and the one fading out', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    const slides = page.locator('.hero [data-slide]');
    const shown = () =>
      slides.evaluateAll((items) =>
        items.flatMap((item, index) => (getComputedStyle(item).display === 'none' ? [] : [index])),
      );
    expect(await shown()).toEqual([0, 1]);
    await page.clock.runFor(SLIDE_INTERVAL + 100);
    expect(await shown()).toEqual([0, 1, 2]);
    await page.clock.runFor(SLIDE_INTERVAL);
    expect(await shown()).toEqual([1, 2, 3]);
    // A photograph is downloaded only when its slide is laid out.
    const loaded = await slides.evaluateAll((items) =>
      items.map(
        (item) =>
          item.querySelector('img')!.complete && item.querySelector('img')!.currentSrc !== '',
      ),
    );
    expect(loaded.slice(4).every((value) => !value)).toBe(true);
  });

  test('stays on the first photograph, with no controls, when motion is reduced', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await page.goto('/');
    await page.clock.runFor(SLIDE_INTERVAL * 2);
    await expect(page.locator('.hero [data-slide]').first()).toHaveClass(/is-current/);
    await expect(page.locator('.hero [data-pause]')).toBeHidden();
  });
});
