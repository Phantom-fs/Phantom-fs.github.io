import { expect, test } from '@playwright/test';

const normalRoutes = [
  '/',
  '/research/',
  '/publications/',
  '/projects/',
  '/about/',
  '/404.html'
];

test.describe('Scholar overview reading mode', () => {
  test('renders the concise static Academic overview and return paths', async ({
    browser,
    page
  }) => {
    const response = await page.goto('/overview/');

    expect(response?.status()).toBe(200);
    await expect(page.getByRole('main')).toHaveAttribute(
      'data-route',
      'overview'
    );
    await expect(
      page.getByRole('heading', { level: 1, name: 'Academic overview' })
    ).toBeVisible();
    await expect(page.locator('[data-back-to-top]')).toHaveAttribute(
      'href',
      '#page-top'
    );
    await expect(page.locator('[data-back-to-top]')).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator('[data-back-to-top]')).toBeVisible();

    for (const heading of [
      'About',
      'Google Scholar impact',
      'News',
      'Selected publications',
      'Experience',
      'Education',
      'Honors',
      'Teaching and academic service',
      'Get in touch'
    ]) {
      await expect(
        page.getByRole('heading', { level: 2, name: heading })
      ).toBeVisible();
    }
    expect(
      await page
        .getByRole('heading', { level: 2, name: 'Google Scholar impact' })
        .evaluate((element) =>
          Number.parseFloat(getComputedStyle(element).fontSize)
        )
    ).toBeGreaterThanOrEqual(28);

    const impact = page.getByLabel('Google Scholar impact');
    for (const label of [
      'Total citations',
      'h-index',
      'i10-index',
      'Publications'
    ]) {
      await expect(impact.getByText(label, { exact: true })).toBeVisible();
    }

    const ntuExperience = page
      .getByRole('heading', {
        level: 3,
        name: 'Nanyang Technological University (NTU), Singapore'
      })
      .locator('..');
    await expect(ntuExperience).toBeVisible();
    const advisor = ntuExperience.getByText('Advisor:', { exact: true });
    await expect(advisor).toBeVisible();
    await expect(advisor).not.toHaveAttribute('href');
    await expect(
      ntuExperience.getByRole('link', { name: 'Dr. Si Yong Yeo' })
    ).toBeVisible();
    await expect(
      page.getByRole('heading', {
        level: 3,
        name: 'Bachelor of Technology in Computer Science and Engineering'
      })
    ).toBeVisible();

    const returnButton = page.locator('.site-footer [data-overview-return]');
    await expect(page.locator('[data-overview-return]')).toHaveCount(1);
    await expect(returnButton).toHaveCSS('min-height', '44px');
    await expect(returnButton).toHaveCSS('text-decoration-line', 'none');
    await expect(returnButton).toHaveCSS('border-top-style', 'solid');
    await expect(returnButton).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)'
    );
    await returnButton.hover();
    await expect(returnButton).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)'
    );
    await expect(
      page.locator('[data-overview-selected-publication]')
    ).toHaveCount(10);
    await expect(page.locator('[data-overview-publication-group]')).toHaveCount(
      6
    );
    await expect(
      page.getByText(
        'HERALD protects selected sensitive tokens with client-side deterministic ciphertext while preserving context and downstream clinical utility.',
        { exact: true }
      )
    ).toHaveCount(0);
    await expect(page.locator('[data-overview-news-item]')).not.toHaveCount(0);
    const overviewNews = page.locator('[data-overview-news-item]');
    await expect(overviewNews).toHaveCount(5);
    await expect(overviewNews.first()).toContainText(
      'Accepted at ACM Transactions on Computing for Healthcare'
    );
    expect(await overviewNews.allTextContents()).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/published/i)])
    );
    await expect(page.locator('details.summary-disclosure')).toHaveCount(0);
    await expect(
      page.getByRole('heading', { level: 2, name: 'Research areas' })
    ).toHaveCount(0);
    await expect(
      page.getByRole('heading', { level: 2, name: 'Projects' })
    ).toHaveCount(0);
    await expect(page.locator('[data-experience-description]')).toHaveCount(0);
    await expect(page.getByText(/diagnostics|OpenAlex/i)).toHaveCount(0);

    const publicationGroup = page
      .locator('[data-overview-publication-group]')
      .first();
    const publicationGroupHeading = publicationGroup.getByRole('heading', {
      level: 3
    });
    const publicationLink = publicationGroup.getByRole('link').first();
    await expect(publicationLink).toHaveCSS('text-decoration-line', 'none');
    const reference = page.locator('.overview-summary-list p').first();
    await expect(page.locator('.overview-byline')).toHaveCSS(
      'color',
      await reference.evaluate((el) => getComputedStyle(el).color)
    );
    await expect(page.locator('.reviewer-editions')).toHaveText(
      '(ICASSP) · 2026, 2027'
    );
    await expect(page.locator('h3 + p:has(.reviewer-editions)')).toHaveText(
      'IEEE International Conference on Acoustics, Speech and Signal Processing (ICASSP) · 2026, 2027'
    );
    await expect(publicationLink).toHaveCSS(
      'color',
      await reference.evaluate((el) => getComputedStyle(el).color)
    );
    const entryTitle = page.locator('.overview-summary-list h3').first();
    await expect(publicationLink).toHaveCSS('font-weight', '400');
    await expect(publicationLink).toHaveCSS(
      'font-family',
      await entryTitle.evaluate((el) => getComputedStyle(el).fontFamily)
    );
    const titleColor = await publicationLink.evaluate(
      (el) => getComputedStyle(el).color
    );
    await publicationLink.focus();
    await expect(publicationLink).not.toHaveCSS('color', titleColor);
    await expect(publicationLink).toHaveCSS('text-decoration-line', 'none');
    await publicationLink.blur();
    expect(
      await publicationGroupHeading.evaluate(
        (element) => getComputedStyle(element).color
      )
    ).not.toBe(
      await publicationLink.evaluate(
        (element) => getComputedStyle(element).color
      )
    );
    const publicationGroupHeadingSize = await publicationGroupHeading.evaluate(
      (element) => Number.parseFloat(getComputedStyle(element).fontSize)
    );
    expect(publicationGroupHeadingSize).toBeGreaterThanOrEqual(18);
    expect(publicationGroupHeadingSize).toBeLessThanOrEqual(22);
    expect(publicationGroupHeadingSize).toBeLessThan(
      await page
        .getByRole('heading', { level: 2, name: 'Selected publications' })
        .evaluate((element) =>
          Number.parseFloat(getComputedStyle(element).fontSize)
        )
    );

    const contactAction = page.locator('.site-footer__contact');
    await expect(contactAction).toHaveCount(1);
    await expect(contactAction).toHaveAttribute(
      'href',
      /^mailto:farhansheth\.jb@gmail\.com/
    );
    await expect(contactAction.locator('svg')).toHaveCount(0);
    expect(
      await contactAction.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).minHeight)
      )
    ).toBeGreaterThanOrEqual(44);

    const staticContext = await browser.newContext({
      javaScriptEnabled: false
    });
    const staticPage = await staticContext.newPage();
    await staticPage.goto('/overview/');
    await expect(
      staticPage.getByRole('heading', {
        level: 2,
        name: 'Selected publications'
      })
    ).toBeVisible();
    await expect(staticPage.locator('details.summary-disclosure')).toHaveCount(
      0
    );
    await staticContext.close();
  });

  test('exposes Scholar view from every normal route and preserves an aligned overview return action', async ({
    page
  }) => {
    for (const route of normalRoutes) {
      await page.goto(route);
      const scholarView = page.locator('[data-header-scholar-view]');
      await expect(scholarView).toHaveAttribute('href', '/overview/');
      await expect(scholarView).toHaveClass(/\bcontrol\b/);
      await expect(scholarView).toHaveCSS('min-height', '44px');
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('[data-header-scholar-view]')).toBeHidden();
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await expect(
      page
        .getByRole('dialog', { name: 'Navigation' })
        .getByRole('link', { name: 'Scholar view', exact: true })
    ).toHaveAttribute('href', '/overview/');

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/overview/');
    await expect(page.locator('[data-header-full-site]')).toHaveAttribute(
      'href',
      '/'
    );
    await expect(page.locator('[data-header-full-site]')).toHaveCSS(
      'min-height',
      '44px'
    );
    expect(
      await page
        .getByRole('navigation', { name: 'Primary navigation' })
        .locator('a')
        .evaluateAll((links) => links.map((link) => link.textContent?.trim()))
    ).toEqual(['Home', 'Research', 'Publications', 'Projects', 'About']);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    expect(
      await page
        .getByRole('dialog', { name: 'Navigation' })
        .getByRole('navigation', { name: 'Mobile primary navigation' })
        .locator('a')
        .evaluateAll((links) => links.map((link) => link.textContent?.trim()))
    ).toEqual(['Home', 'Research', 'Publications', 'Projects', 'About']);
  });

  test('renders a restrained footer identity and contact utility on every route', async ({
    page
  }) => {
    for (const route of [...normalRoutes, '/overview/']) {
      await page.goto(route);

      await page.evaluate(() => {
        window.scrollTo(0, 0);
      });

      // Make sure the browser really reached the component's hidden threshold.
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeLessThan(160);

      // Explicitly notify the scroll-driven component after position settles.
      await page.evaluate(() => {
        window.dispatchEvent(new Event('scroll'));
      });

      const footer = page.locator('.site-footer');
      const contact = footer.locator('.site-footer__contact');
      const backToTop = page.locator('[data-back-to-top]');

      await expect(
        footer.getByText('© 2026 Farhan Sheth', { exact: true })
      ).toBeVisible();
      await expect(
        footer.getByRole('heading', { name: 'Get in touch' })
      ).toBeVisible();
      await expect(contact).toHaveText('farhansheth.jb@gmail.com');
      await expect(contact.locator('svg')).toHaveCount(0);
      await expect(contact).toHaveCSS('min-height', '44px');
      await expect(
        footer
          .getByRole('navigation', { name: 'Research profiles' })
          .locator('a')
      ).toHaveCount(7);

      await expect(backToTop).toHaveAttribute('href', '#page-top');
      await expect(
        backToTop,
        `Back-to-top should be hidden at the top of ${route}`
      ).toBeHidden();
    }
    await page.goto('/about/');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator('[data-back-to-top]')).toBeVisible();
  });

  test('keeps the footer return link clear of Back to top on phones', async ({
    page
  }) => {
    await page.goto('/overview/');
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 720 });
      await page.evaluate(() =>
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: 'instant'
        })
      );
      const backToTop = page.locator('[data-back-to-top]');
      await expect(backToTop).toBeVisible();
      const back = await backToTop.boundingBox();
      const link = await page.locator('[data-overview-return]').boundingBox();
      expect(link!.x + link!.width + 12).toBeLessThanOrEqual(back!.x);
    }
  });

  test('keeps the static summary within the 320px and 200% zoom reflow boundary', async ({
    browser
  }) => {
    // A 320px CSS viewport is the effective width of a 640px device at 200% zoom.
    const reflow = await browser.newContext({
      viewport: { width: 320, height: 568 }
    });
    const page = await reflow.newPage();

    await page.goto('/overview/');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Selected publications' })
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);

    await reflow.close();
  });
});
