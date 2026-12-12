import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const expectTheme = async (page: Page, theme: 'light' | 'dark') => {
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(
    page.getByRole('button', {
      name: theme === 'dark' ? 'Use light theme' : 'Use dark theme'
    })
  ).toHaveAttribute('aria-pressed', String(theme === 'dark'));
  // URL/theme updates precede native transition completion; do not interrupt it
  // with the next history action in this state-persistence test.
  await expect(page.locator('html')).not.toHaveAttribute(
    'data-astro-transition',
    /.+/
  );
};

const researchRoute = /\/research\/(?:#healthcare-clinical-ai)?$/;

test.describe('global academic atlas shell', () => {
  test('tracks page reading progress in both directions and respects motion preferences', async ({
    page
  }) => {
    await page.route('https://mapmyvisitors.com/**', (route) =>
      route.fulfill({ contentType: 'application/javascript', body: '' })
    );
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const rule = page.locator('site-reading-progress');
    await expect(rule).toHaveCount(1);
    const fraction = () =>
      rule.locator('span').evaluate((line) => {
        const track = line.parentElement!.getBoundingClientRect();
        return (line.getBoundingClientRect().right - track.left) / track.width;
      });
    const scrollToFraction = (value: number) =>
      page.evaluate((target) => {
        const root = document.documentElement;
        window.scrollTo({
          top: target * (root.scrollHeight - root.clientHeight),
          behavior: 'instant'
        });
      }, value);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      for (const target of [0, 0.5, 1, 0.25]) {
        await scrollToFraction(target);
        await expect.poll(fraction).toBeCloseTo(target, 2);
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(rule).toBeHidden();
    await page.locator('header a[href="/research/"]').first().click();
    await expect(page).toHaveURL(/\/research\//);
    await expect(rule).toHaveCount(1);
    await expect(rule).toBeHidden();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // The URL changes before the Research tabs finish setting the page height.
    await expect(
      page.locator(
        '[data-chapter-enhanced="true"] [data-chapter-panel]:visible'
      )
    ).toHaveCount(1);
    await expect(page.locator('html')).not.toHaveAttribute(
      'data-astro-transition',
      /.+/
    );
    await page.evaluate(() => document.fonts.ready);
    await scrollToFraction(0.75);
    await expect.poll(fraction).toBeCloseTo(0.75, 2);
    await page.goBack();
    await expect(page.locator('main')).toHaveAttribute('data-route', 'home');
    await expect(page.locator('html')).not.toHaveAttribute(
      'data-astro-transition',
      /.+/
    );
    await expect(rule).toHaveCount(1);
    // History can still be restoring the last Home position after the page swap.
    await expect.poll(fraction).toBeCloseTo(0.25, 2);
    await scrollToFraction(0.5);
    await expect.poll(fraction).toBeCloseTo(0.5, 2);
  });

  test('serves a semantic recovery page with metadata and no serious axe violations @a11y', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    await page.goto('/404.html');

    await expect(
      page.getByRole('link', { name: 'Skip to content' })
    ).toBeAttached();
    await expect(page.getByRole('main')).toContainText(
      'This page could not be found.'
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://farhansheth.com/404.html'
    );
    await expect(
      page.locator('script[type="application/ld+json"]')
    ).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex'
    );

    const report = await new AxeBuilder({ page }).analyze();
    expect(
      report.violations.filter(
        ({ impact }) => impact === 'serious' || impact === 'critical'
      )
    ).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('opens, dismisses, and restores focus from the mobile menu', async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/404.html');
    const menu = page.getByRole('button', { name: 'Menu', exact: true });

    await menu.click();
    await expect(
      page.getByRole('dialog', { name: 'Navigation' })
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeHidden();
    await expect(menu).toBeFocused();
  });

  test('persists an explicit theme choice and does not introduce horizontal overflow', async ({
    page
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/404.html');
    const toggle = page.getByRole('button', { name: /Use (light|dark) theme/ });

    await toggle.click();
    const selectedTheme = await page.locator('html').getAttribute('data-theme');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      selectedTheme ?? 'light'
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
  });

  test('keeps a manual theme override through client navigation, history, and reload', async ({
    page
  }) => {
    // External widget availability is exercised separately from theme lifecycle.
    await page.route('https://mapmyvisitors.com/**', (route) =>
      route.fulfill({ body: '', contentType: 'application/javascript' })
    );
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('shell-theme-regression-ready')) {
        localStorage.removeItem('atlas-theme');
        sessionStorage.setItem('shell-theme-regression-ready', 'true');
      }
    });

    await page.goto('/');
    await expectTheme(page, 'light');
    await page.getByRole('button', { name: 'Use dark theme' }).click();
    await expectTheme(page, 'dark');

    await page
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('link', { name: 'Research', exact: true })
      .click();
    await expect(page).toHaveURL(researchRoute);
    await expectTheme(page, 'dark');

    await page
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('link', { name: 'Publications', exact: true })
      .click();
    await expect(page).toHaveURL(/\/publications\/$/);
    await expectTheme(page, 'dark');

    await page.goBack();
    await expect(page).toHaveURL(researchRoute);
    await expectTheme(page, 'dark');

    await page.goForward();
    await expect(page).toHaveURL(/\/publications\/$/);
    await expectTheme(page, 'dark');

    await page.reload();
    await expectTheme(page, 'dark');
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('opens the swapped mobile menu on its first click and restores focus', async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    const initialDialog = page.getByRole('dialog', { name: 'Navigation' });
    await initialDialog
      .getByRole('link', { name: 'Research', exact: true })
      .click();
    await expect(page).toHaveURL(researchRoute);

    const swappedMenu = page.getByRole('button', { name: 'Menu', exact: true });
    await swappedMenu.click();
    await expect(
      page.getByRole('dialog', { name: 'Navigation' })
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeHidden();
    await expect(swappedMenu).toBeFocused();
  });

  test('keeps route headings at the route scale and exposes visible interactive states in both themes', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/404.html');

    const heading = page.getByRole('heading', {
      level: 1,
      name: 'This page could not be found.'
    });
    await expect(heading).toHaveCSS('font-size', '48px');
    const home = page.locator('.action-group .action--primary');
    await expect(home).toHaveCSS('background-color', 'rgb(76, 106, 146)');

    const restingBackground = await home.evaluate(
      (element) => getComputedStyle(element).backgroundColor
    );
    await home.hover();
    expect(
      await home.evaluate(
        (element) => getComputedStyle(element).backgroundColor
      )
    ).not.toBe(restingBackground);
    await home.focus();
    await expect(home).toHaveCSS('outline-style', 'solid');

    await page.mouse.move(0, 0);
    await page.getByRole('button', { name: 'Use dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      'rgb(32, 35, 37)'
    );
    await expect(home).toHaveCSS('background-color', 'rgb(164, 186, 212)');
  });

  test('keeps navigation selection and expanded state semantic at the mobile boundary', async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/404.html');

    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(
      page.getByRole('dialog', { name: 'Navigation' })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Close menu' }).click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  test('maintains reflow through every approved shell breakpoint', async ({
    page
  }) => {
    for (const viewport of [
      { height: 568, width: 320 },
      { height: 844, width: 390 },
      { height: 1024, width: 767 },
      { height: 1024, width: 768 },
      { height: 700, width: 1023 },
      { height: 768, width: 1024 },
      { height: 900, width: 1439 },
      { height: 900, width: 1440 },
      { height: 1080, width: 1920 }
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/404.html');
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        )
      ).toBe(true);
    }
  });

  test('publishes an indexable canonical sitemap and crawler directive', async ({
    page
  }) => {
    const sitemapIndex = await page.request.get('/sitemap-index.xml');
    const sitemap = await page.request.get('/sitemap-0.xml');
    const rss = await page.request.get('/rss.xml');
    const robots = await page.request.get('/robots.txt');

    await expect(sitemapIndex).toBeOK();
    expect(sitemap.ok()).toBe(true);
    await expect(sitemap).toBeOK();
    expect(await sitemapIndex.text()).toContain(
      '<loc>https://farhansheth.com/sitemap-0.xml</loc>'
    );
    const locations = [
      ...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)
    ].map(([, location]) => location);
    expect(new Set(locations)).toEqual(
      new Set([
        'https://farhansheth.com/',
        'https://farhansheth.com/research/',
        'https://farhansheth.com/publications/',
        'https://farhansheth.com/projects/',
        'https://farhansheth.com/about/',
        'https://farhansheth.com/overview/',
        ...[
          'alzheimer-detection',
          'cross-lingual-generator-attribution',
          'curved-worlds',
          'herald',
          'herbify',
          'learning-heat',
          'recruitview',
          'signal-eacl-2026',
          'soil-classification',
          'uc-prun'
        ].map((slug) => `https://farhansheth.com/publications/${slug}/`)
      ])
    );
    expect(locations).toHaveLength(16);
    expect(locations).not.toContain('https://farhansheth.com/404.html');
    for (const location of locations) {
      const document = await page.request.get(new URL(location).pathname);
      expect(document.ok(), location).toBe(true);
      expect(await document.text(), location).toContain(
        `<link rel="canonical" href="${location}"`
      );
    }
    expect(await rss.text()).toContain('<rss');
    expect(await robots.text()).toContain(
      'Sitemap: https://farhansheth.com/sitemap-index.xml'
    );
  });

  test('serves exact static artifacts with MIME types and a plain 404', async ({
    page
  }) => {
    const favicon = await page.request.get('/favicon.svg');
    const missing = await page.request.get('/not-an-artifact');

    await expect(favicon).toBeOK();
    expect(favicon.headers()['content-type']).toContain('image/svg+xml');
    expect(missing.status()).toBe(404);
    expect(await missing.text()).toBe('Not found');
  });
});
