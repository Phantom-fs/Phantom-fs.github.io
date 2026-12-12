import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Publications catalog and approved detail routes', () => {
  for (const width of [390, 768, 1360]) {
    test(`switches between selected and all publications at ${width}px`, async ({
      page
    }) => {
      await page.setViewportSize({ width, height: 860 });
      await page.goto('/publications/');
      const selected = page.getByRole('button', {
        name: 'Selected publications',
        exact: true
      });
      const all = page.getByRole('button', {
        name: 'All publications',
        exact: true
      });
      const visible = page.locator('[data-publication-record]:visible');
      await expect(selected).toHaveAttribute('aria-pressed', 'true');
      await expect(visible).toHaveCount(12);
      if (width < 1024) {
        const bounds = (await page.locator('.publication-view').boundingBox())!;
        const viewport = await page.evaluate(
          () => document.documentElement.clientWidth
        );
        expect(bounds.x + bounds.width / 2).toBeCloseTo(viewport / 2, 0);
      }
      expect(
        await page
          .locator('[data-publication-record][hidden]')
          .evaluateAll((es) =>
            es.map((e) => e.getAttribute('data-publication-id')).sort()
          )
      ).toEqual([
        'chest-xray-encryption',
        'data-efficient-neuroimaging',
        'geological-rock-classification',
        'mango-leaf-disease',
        'phishing-discrete-models',
        'phishing-llm'
      ]);
      await expect(page.locator('[data-publication-group-count]')).toHaveText([
        '2 papers',
        '1 paper',
        '1 paper',
        '3 papers',
        '2 papers',
        '3 papers'
      ]);
      await all.click();
      await expect(visible).toHaveCount(18);
      await expect(page).toHaveURL(/view=all/);
      await page.reload();
      await expect(all).toHaveAttribute('aria-pressed', 'true');
      const search = page.getByRole('searchbox');
      await search.fill('Discover Computing');
      await expect(visible).toHaveCount(1);
      await selected.click();
      await expect(visible).toHaveCount(0);
      await expect(page.locator('[data-publication-no-results]')).toBeVisible();
      await all.click();
      await expect(search).toHaveValue('Discover Computing');
      await expect(visible).toHaveCount(1);
    });
  }

  test('shares the research order across routes and sorts clinical records by date', async ({
    page,
    browser
  }) => {
    const categories = [
      'Healthcare & Clinical AI',
      'Multimodal & Human-Centered AI',
      'Privacy, Trust & Safety',
      'Speech, Audio & Synthetic Media',
      'Earth & Agricultural Intelligence',
      'Scientific & Applied AI'
    ];
    await page.goto('/');
    await expect(page.locator('[data-domain-relationship] h3')).toHaveText(
      categories
    );
    await page.goto('/research/');
    await expect(page.getByRole('tab')).toHaveText(categories);
    await page.goto('/overview/');
    await expect(
      page.locator('[data-overview-publication-group] h3')
    ).toHaveText(categories);
    const staticContext = await browser.newContext({
      javaScriptEnabled: false
    });
    try {
      for (const catalog of [await staticContext.newPage(), page]) {
        await catalog.goto('/publications/?view=all');
        await expect(
          catalog.locator('[data-publication-category] h2')
        ).toHaveText(categories);
        const clinical = catalog.locator('[data-publication-category]').first();
        expect(
          await clinical
            .locator('[data-publication-record]')
            .evaluateAll((records) =>
              records.map((record) =>
                record.getAttribute('data-publication-id')
              )
            )
        ).toEqual([
          'alzheimer-detection',
          'uc-prun',
          'data-efficient-neuroimaging',
          'chest-xray-encryption'
        ]);
      }
    } finally {
      await staticContext.close();
    }
    const controls = page.getByRole('group', {
      name: 'Research category',
      exact: true
    });
    await expect(controls.locator('label span')).toHaveText(categories);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /Filters/ }).click();
    await expect(
      page
        .getByRole('dialog')
        .getByRole('group', { name: 'Research category' })
        .locator('label span')
    ).toHaveText(categories);
  });
  test('waits for client readiness before accepting the first mobile filter click', async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    let releaseHydration!: () => void;
    const hydration = new Promise<void>((resolve) => {
      releaseHydration = resolve;
    });
    await page.route(
      /\/_astro\/PublicationExplorer\.[^/]+\.js$/,
      async (route) => {
        await hydration;
        await route.continue();
      }
    );
    await page.goto('/publications/', { waitUntil: 'domcontentloaded' });
    const trigger = page.getByRole('button', { name: /Filters/ });
    try {
      await expect(trigger).toBeDisabled();
      await expect(page.locator('[data-publication-record]')).toHaveCount(18);
    } finally {
      releaseHydration();
    }
    await expect(trigger).toBeEnabled();
    await trigger.click();
    await expect(
      page.getByRole('dialog', { name: 'Filter publications' })
    ).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });
  test('opens the matching papers from each homepage venue and searches conference editions', async ({
    page
  }) => {
    const venuePapers = {
      EACL: ['signal-eacl-2026'],
      Interspeech: ['alzheimer-detection'],
      'IJCNLP-AACL': ['cross-lingual-generator-attribution', 'curved-worlds'],
      'ACM HEALTH': ['uc-prun'],
      EAAI: ['soil-classification'],
      ICHMT: ['learning-heat']
    };
    await page.route('https://mapmyvisitors.com/**', (route) => route.abort());
    const visibleIds = () =>
      page
        .locator('[data-publication-record]:visible')
        .evaluateAll((records) =>
          records
            .map((record) => record.getAttribute('data-publication-id'))
            .sort()
        );
    for (const [venue, ids] of Object.entries(venuePapers)) {
      await page.goto('/');
      await page
        .locator('[data-hero-venues]')
        .getByRole('link', { name: venue, exact: true })
        .click();
      await expect(page.getByRole('searchbox')).toHaveValue(venue);
      await expect.poll(visibleIds).toEqual(ids);
    }
    await expect(
      page.locator(
        '[data-publication-id="cross-lingual-generator-attribution"] .publication-venue-caption'
      )
    ).toHaveText('IJCNLP-AACL 2025');
    for (const [query, ids] of [
      ['eacl 2026', venuePapers.EACL],
      ['EAAI 2025', venuePapers.EAAI],
      ['IJCNLP-AACL 2025', venuePapers['IJCNLP-AACL']],
      ['IJCNLP-AACL Findings', ['cross-lingual-generator-attribution']],
      [
        'ACM Transactions on Computing for Healthcare',
        venuePapers['ACM HEALTH']
      ],
      ['IJCNLP-AACL 2024', []]
    ] as const) {
      await page.getByRole('searchbox').fill(query);
      await expect.poll(visibleIds).toEqual(ids);
    }
  });

  test('restores the filtered catalog after leaving and using browser back', async ({
    page
  }) => {
    await page.goto('/publications/?q=herald');
    await expect(
      page.getByText('Total publications: 1', { exact: true })
    ).toBeVisible();
    for (const [name, route] of [
      ['Research', 'research'],
      ['About', 'about'],
      ['Projects', 'projects']
    ]) {
      await page
        .getByRole('navigation', { name: 'Primary navigation' })
        .getByRole('link', { name, exact: true })
        .click();
      await expect(page.locator('main')).toHaveAttribute('data-route', route);
      await page.goBack();
      await expect(page).toHaveURL('/publications/?q=herald');
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'Publications',
          exact: true
        })
      ).toBeVisible();
      await expect(page.getByRole('searchbox')).toHaveValue('herald');
      await expect(
        page.getByText('Total publications: 1', { exact: true })
      ).toBeVisible();
      expect(await page.evaluate(() => history.state?.index)).toEqual(
        expect.any(Number)
      );
      await page.goForward();
      await expect(page.locator('main')).toHaveAttribute('data-route', route);
      await page.goBack();
      await expect(page.getByRole('searchbox')).toHaveValue('herald');
      await expect(
        page.getByText('Total publications: 1', { exact: true })
      ).toBeVisible();
    }
  });
  test('keeps every publication category and resource readable without island hydration', async ({
    browser
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/publications/');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Publications' })
    ).toBeVisible();
    await expect(page.locator('[data-publication-category]')).toHaveCount(6);
    await expect(page.locator('[data-publication-record]')).toHaveCount(18);
    await expect(page.locator('[data-publication-record] details')).toHaveCount(
      36
    );
    const catalog = page.locator('[data-publication-catalog]');
    await expect(catalog).not.toContainText('Status:');
    await expect(catalog).not.toContainText('Open access');
    await expect(catalog).not.toContainText('Access may vary');
    await expect(catalog).not.toContainText('Citation data is stale');
    await expect(catalog).not.toContainText(/stale/i);
    await expect(catalog).not.toContainText('Slate Scholar');
    await expect(catalog.locator('[data-year]')).toHaveCount(0);
    await expect(catalog.locator('.citation-metric__source')).toHaveCount(0);
    await expect(
      page.getByRole('link', {
        name: /^Selective Token-Level Cryptographic Redaction/
      })
    ).toHaveAttribute('href', '/publications/herald/');
    await expect(
      page.getByRole('link', { name: 'Read paper' }).first()
    ).toBeVisible();
    await context.close();
  });

  test('keeps collapsed publication records compact for catalogue scanning', async ({
    page
  }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/publications/?view=all');
    await expect(page.locator('[data-publication-record]:visible')).toHaveCount(
      18
    );
    await page.evaluate(() => document.fonts.ready);

    const firstRecord = page.locator('[data-publication-id="herald"]');
    const title = firstRecord.locator('[data-publication-title]');
    const firstSummary = firstRecord.locator('summary').first();

    expect(
      await title.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize)
      )
    ).toBeLessThanOrEqual(28);
    expect(
      await title.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize)
      )
    ).toBeGreaterThanOrEqual(20);
    await expect(title).toHaveCSS(
      'text-wrap',
      testInfo.project.name === 'firefox' ? 'balance' : 'pretty'
    );
    expect(
      await firstSummary.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize)
      )
    ).toBeLessThanOrEqual(12);
    expect(
      await firstSummary.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).minHeight)
      )
    ).toBeGreaterThanOrEqual(44);
    // A left-hand figure narrows the long title; preserve a compact bound for
    // the illustrated layout while checking the requested 4:3 thumbnail.
    const thumbnail = await firstRecord
      .locator('.publication-figure')
      .boundingBox();
    expect(thumbnail!.width / thumbnail!.height).toBeCloseTo(4 / 3, 2);
    expect(
      await firstRecord.evaluate((element) => element.clientHeight)
    ).toBeLessThanOrEqual(500);
    await expect(title).toHaveCSS('overflow-wrap', 'normal');
    await expect(firstRecord).toHaveCSS('border-top-width', '1px');
    await expect(firstRecord).toHaveCSS('border-radius', '10px');
    await expect(firstRecord).toHaveCSS('padding-top', '16px');
    const restingBorder = await firstRecord.evaluate(
      (element) => getComputedStyle(element).borderTopColor
    );
    const restingBackground = await firstRecord.evaluate(
      (element) => getComputedStyle(element).backgroundColor
    );
    await firstRecord.hover();
    await expect(firstRecord).toHaveCSS('border-top-color', restingBorder);
    await expect
      .poll(() =>
        firstRecord.evaluate(
          (element) => getComputedStyle(element).backgroundColor
        )
      )
      .not.toBe(restingBackground);
    const figure = firstRecord.locator('[data-publication-figure]');
    await expect(figure).toHaveCSS('border-top-width', '0px');
    await figure.hover();
    await expect(figure).toHaveCSS('border-top-width', '0px');
    expect(
      await firstRecord
        .locator('.publication-record__taxonomy')
        .evaluate((element) => Number.parseFloat(getComputedStyle(element).gap))
    ).toBeGreaterThan(0);
    const secondRecord = page.locator(
      '[data-publication-id="herald"] + [data-publication-record]'
    );
    expect(
      (await secondRecord.boundingBox())!.y -
        ((await firstRecord.boundingBox())!.y +
          (await firstRecord.boundingBox())!.height)
    ).toBeGreaterThanOrEqual(12);
    const subjectAuthors = page
      .locator('[aria-label="Ordered authors"] li')
      .filter({ hasText: 'Farhan Sheth' });
    expect(await subjectAuthors.count()).toBeGreaterThan(0);
    expect(
      (
        await subjectAuthors.evaluateAll((authors) =>
          authors.map((author) =>
            Number.parseInt(getComputedStyle(author).fontWeight, 10)
          )
        )
      ).every((weight) => weight >= 700)
    ).toBe(true);
  });

  test('places Scholar citation evidence alongside bibliography metadata', async ({
    page
  }) => {
    await page.goto('/publications/?view=all');
    await expect(page.locator('[data-publication-record]:visible')).toHaveCount(
      18
    );

    const metadata = page.locator('[data-publication-metadata]');
    await expect(metadata).toHaveCount(18);
    expect(
      await metadata.evaluateAll((entries) =>
        entries.every((entry) => {
          const venue = entry.querySelector('.publication-identity__venue');
          const cited = entry.querySelector('[data-catalog-citation]');
          return Boolean(
            venue?.textContent?.trim() &&
            cited &&
            cited.getBoundingClientRect().top >=
              venue.getBoundingClientRect().bottom + 6
          );
        })
      )
    ).toBe(true);
    const firstRecord = page.locator('[data-publication-record]').first();
    await expect(firstRecord.locator('[data-catalog-citation]')).toHaveText(
      /Cited by \d+/
    );
    await expect(
      firstRecord.locator('[data-publication-metadata]')
    ).toContainText('Cited by');
    expect(
      await page
        .locator('[data-publication-category]')
        .first()
        .locator('h2')
        .evaluate((element) => getComputedStyle(element, '::after').content)
    ).toBe('none');
    await expect(page.getByRole('main')).toContainText(
      'Journal articles, conference papers, and preprints organized by research area.'
    );
  });

  test('restores a URL-persisted catalog query and announces one settled result state', async ({
    page
  }) => {
    await page.goto('/publications/?q=soil-classification&sort=title');

    await expect(
      page.getByRole('searchbox', { name: 'Search publications' })
    ).toHaveValue('soil-classification');
    await expect(
      page.locator(
        '[data-publication-category]:not([hidden]) [data-publication-record]:not([hidden])'
      )
    ).toHaveCount(1);
    await expect(page.locator('[data-publication-result-count]')).toHaveText(
      'Total publications: 1'
    );
    await expect(page).toHaveURL(/q=soil-classification.*sort=title/);
  });

  test('shows exactly the three 2024 publications selected by the year filter', async ({
    page
  }) => {
    await page.goto('/publications/?year=2024&view=all');

    await expect(page.locator('[data-publication-visible-count]')).toHaveText(
      'Total publications: 3'
    );
    await expect(
      page.locator(
        '[data-publication-category]:not([hidden]) [data-publication-record]:not([hidden])'
      )
    ).toHaveCount(3);
    await expect(page.locator('[data-active-filter-summary]')).toHaveText(
      '2024'
    );
  });

  test('does not paint records excluded by the 2024 year filter', async ({
    page
  }) => {
    await page.goto('/publications/?year=2024&view=all');

    const hiddenRecords = page.locator('[data-publication-record][hidden]');
    await expect(hiddenRecords).toHaveCount(15);
    expect(
      await hiddenRecords.evaluateAll((records) =>
        records.every((record) => {
          const styles = getComputedStyle(record);
          return (
            styles.display === 'none' &&
            record.getBoundingClientRect().height === 0
          );
        })
      )
    ).toBe(true);
  });

  test('hydrates an incoming search and year state without a reconciliation error', async ({
    page
  }) => {
    const hydrationErrors: string[] = [];
    page.on('console', (message) => {
      if (
        message.type() === 'error' &&
        message.text().includes("SSR'd HTML containing different DOM-nodes")
      ) {
        hydrationErrors.push(message.text());
      }
    });

    await page.goto('/publications/?q=soil-classification&year=2025');

    await expect(page.locator('[data-publication-visible-count]')).toHaveText(
      'Total publications: 1'
    );
    expect(hydrationErrors).toEqual([]);
  });

  test('uses a draft mobile filter dialog and restores the trigger after cancellation', async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/publications/');

    const trigger = page.getByRole('button', { name: /Filters/ });
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const dialog = page.getByRole('dialog', { name: 'Filter publications' });
    await expect(dialog).toBeVisible();
    await dialog
      .getByRole('checkbox', { name: 'Healthcare & Clinical AI' })
      .check();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(page).toHaveURL('/publications/');
    await expect(trigger).toBeFocused();

    await trigger.click();
    await dialog
      .getByRole('checkbox', { name: 'Healthcare & Clinical AI' })
      .check();
    await dialog.getByRole('checkbox', { name: '2026' }).check();
    await expect(dialog.getByRole('checkbox', { name: '2026' })).toBeChecked();
    await dialog.getByRole('button', { name: 'Apply filters' }).click();
    await expect(page).toHaveURL(/category=Healthcare/);
    await expect(page).toHaveURL(/year=2026/);
    await expect(
      page.locator(
        '[data-publication-category]:not([hidden]) [data-publication-record]:not([hidden])'
      )
    ).toHaveCount(2);
    await expect(page.locator('[data-active-filter-summary]')).toHaveText(
      'Healthcare & Clinical AI · 2026'
    );
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page).toHaveURL('/publications/');
    await expect(page.locator('[data-publication-category]')).toHaveCount(6);
    await expect(page.locator('[data-publication-groups]')).toBeVisible();
  });

  test('combines mobile title search with a year filter in the card catalogue', async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/publications/');
    await page
      .getByRole('searchbox', { name: 'Search publications' })
      .fill('soil classification');

    const trigger = page.getByRole('button', { name: /Filters/ });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Filter publications' });
    await dialog.getByRole('checkbox', { name: '2025' }).check();
    await dialog.getByRole('button', { name: 'Apply filters' }).click();

    await expect(page).toHaveURL(/q=soil\+classification/);
    await expect(page).toHaveURL(/year=2025/);
    await expect(
      page.locator(
        '[data-publication-category]:not([hidden]) [data-publication-record]:not([hidden])'
      )
    ).toHaveCount(1);
    await expect(page.locator('[data-publication-result-count]')).toHaveText(
      'Total publications: 1'
    );
  });

  test('keeps filters persistent beside results at the 1024px threshold', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1023, height: 768 });
    await page.goto('/publications/');
    await expect(page.getByRole('button', { name: /Filters/ })).toBeVisible();
    await expect(
      page.locator('.publication-explorer__desktop-filters')
    ).toBeHidden();
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll('*')]
          .filter(
            (element) =>
              element.getBoundingClientRect().right > window.innerWidth
          )
          .map((element) => ({
            className: element.className,
            right: Math.round(element.getBoundingClientRect().right),
            tagName: element.tagName
          }))
          .slice(0, 10)
      )
    ).toEqual([]);

    await page.setViewportSize({ width: 1024, height: 768 });

    await expect(page.getByRole('button', { name: /Filters/ })).toBeHidden();
    const filters = page.locator('.publication-explorer__desktop-filters');
    await expect(filters).toBeVisible();
    await filters
      .getByRole('checkbox', { name: 'Healthcare & Clinical AI' })
      .check();
    await expect(page).toHaveURL(/category=Healthcare/);
    await expect(
      page.locator(
        '[data-publication-category]:not([hidden]) [data-publication-record]:not([hidden])'
      )
    ).toHaveCount(2);
    await expect(page.getByText('Publication type')).toHaveCount(0);
  });

  test('reflows the catalog at every publication breakpoint under accessibility media', async ({
    browser
  }) => {
    const context = await browser.newContext({ hasTouch: true });
    const page = await context.newPage();
    await page.emulateMedia({
      forcedColors: 'active',
      reducedMotion: 'reduce'
    });

    for (const viewport of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1023, height: 768 },
      { width: 1024, height: 700 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 }
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/publications/');
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        )
      ).toBe(true);
    }

    await page.setViewportSize({ width: 320, height: 568 });
    await page.addStyleTag({
      content:
        '* { letter-spacing: 0.12em; word-spacing: 0.16em; line-height: 1.5 !important; }'
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
    expect(
      await page.evaluate(() => matchMedia('(pointer: coarse)').matches)
    ).toBe(true);
    await context.close();
  });

  test('restores a research-domain link as a shareable category filter', async ({
    page
  }) => {
    await page.goto('/publications/?research=healthcare-clinical-ai');

    await expect(page).toHaveURL(/category=Healthcare/);
    await expect(
      page.locator(
        '[data-publication-category]:not([hidden]) [data-publication-record]:not([hidden])'
      )
    ).toHaveCount(2);
  });

  test('applies an incoming domain category during ClientRouter navigation', async ({
    page
  }) => {
    await page.addInitScript(() => {
      document.addEventListener('astro:after-swap', () => {
        const state = window as typeof window & {
          atlasPublicationSwapCount?: number;
        };
        state.atlasPublicationSwapCount =
          (state.atlasPublicationSwapCount ?? 0) + 1;
      });
    });
    await page.goto('/');

    const domainLink = page.locator('[data-domain-publications-link]').first();
    await domainLink.click();

    await expect(page).toHaveURL(/\/publications\/\?category=Healthcare/);
    await expect(page.locator('[data-publication-visible-count]')).toHaveText(
      'Total publications: 4'
    );
    await expect(page.locator('[data-active-filter-summary]')).toHaveText(
      'Healthcare & Clinical AI'
    );
    await expect(
      page.locator('[data-publication-category]:not([hidden])')
    ).toHaveCount(1);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as typeof window & { atlasPublicationSwapCount?: number })
              .atlasPublicationSwapCount ?? 0
        )
      )
      .toBeGreaterThan(0);
  });

  test('restores a Research deep link during ClientRouter navigation', async ({
    page
  }) => {
    await page.addInitScript(() => {
      document.addEventListener('astro:after-swap', () => {
        const state = window as typeof window & {
          atlasPublicationSwapCount?: number;
        };
        state.atlasPublicationSwapCount =
          (state.atlasPublicationSwapCount ?? 0) + 1;
      });
    });
    await page.goto('/research/#privacy-trust-safety');
    await expect(
      page.getByRole('tab', { name: 'Privacy, Trust & Safety', selected: true })
    ).toBeVisible();

    await page
      .getByLabel('Privacy, Trust & Safety')
      .getByRole('link', {
        name: /Selective Token-Level Cryptographic Redaction/
      })
      .click();

    await expect(page).toHaveURL(/\/publications\/\?category=Privacy/);
    await expect(page.locator('[data-publication-visible-count]')).toHaveText(
      'Total publications: 3'
    );
    await expect(page.locator('[data-active-filter-summary]')).toHaveText(
      'Privacy, Trust & Safety'
    );
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as typeof window & { atlasPublicationSwapCount?: number })
              .atlasPublicationSwapCount ?? 0
        )
      )
      .toBeGreaterThan(0);
  });

  test('keeps unpublished catalog labels generic beside citation evidence', async ({
    page
  }) => {
    await page.goto('/publications/');

    const herald = page.locator('[data-publication-id="herald"]');
    await expect(herald.locator('[data-catalog-citation]')).toHaveText(
      /Cited by \d+/
    );
    await expect(herald.locator('.publication-record__status')).toHaveCount(0);
    await expect(herald.locator('[data-publication-metadata]')).toContainText(
      'arXiv preprint'
    );
    await expect(
      herald.locator('[data-publication-metadata]')
    ).not.toContainText(/under review/i);
  });

  test('keeps a combined multi-category result grouped in global sort order', async ({
    page
  }) => {
    const expectedBySort = {
      newest: [
        'herald',
        'alzheimer-detection',
        'uc-prun',
        'data-efficient-neuroimaging',
        'chest-xray-encryption',
        'phishing-llm'
      ],
      oldest: [
        'chest-xray-encryption',
        'phishing-llm',
        'data-efficient-neuroimaging',
        'herald',
        'alzheimer-detection',
        'uc-prun'
      ],
      title: [
        'chest-xray-encryption',
        'data-efficient-neuroimaging',
        'phishing-llm',
        'herald',
        'alzheimer-detection',
        'uc-prun'
      ]
    };
    for (const sort of ['newest', 'oldest', 'title']) {
      await page.goto(
        `/publications/?category=Healthcare%20%26%20Clinical%20AI&category=Privacy%2C%20Trust%20%26%20Safety&year=2025&year=2026&view=all&sort=${sort}`
      );
      const expected = expectedBySort[sort as keyof typeof expectedBySort];
      const groups = page.locator('[data-publication-category]:not([hidden])');
      await expect(page.locator('[data-publication-visible-count]')).toHaveText(
        'Total publications: 6'
      );
      await expect(groups).toHaveCount(2);
      await expect(groups.locator('[data-publication-group-count]')).toHaveText(
        ['4 papers', '2 papers']
      );
      const groupedIds = (
        await groups.evaluateAll((sections) =>
          sections.map((section) => ({
            category: section.getAttribute('data-publication-category'),
            ids: [
              ...section.querySelectorAll(
                '[data-publication-record]:not([hidden])'
              )
            ].map((record) => record.getAttribute('data-publication-id'))
          }))
        )
      ).filter(({ ids }) => ids.length > 0);
      const ids = groupedIds.flatMap(({ ids }) => ids);
      expect(groupedIds).toEqual([
        {
          category: 'Healthcare & Clinical AI',
          ids: expected.filter((id) =>
            [
              'data-efficient-neuroimaging',
              'alzheimer-detection',
              'uc-prun',
              'chest-xray-encryption'
            ].includes(id)
          )
        },
        {
          category: 'Privacy, Trust & Safety',
          ids: expected.filter((id) => ['herald', 'phishing-llm'].includes(id))
        }
      ]);
      expect(new Set(ids).size).toBe(ids.length);
      expect(
        await page.locator('[data-publication-category]:not([hidden])').count()
      ).toBe(2);
      expect(
        await page.locator('[data-publication-category][hidden]').count()
      ).toBeGreaterThan(0);
      await expect(
        page.locator('[data-publication-filtered-results]')
      ).toHaveCount(0);
    }

    await page.goto(
      '/publications/?category=Healthcare%20%26%20Clinical%20AI&category=Privacy%2C%20Trust%20%26%20Safety&year=2025&year=2026&view=all&sort=citations'
    );
    await expect(page.getByLabel('Sort results')).toHaveValue('citations');
    await expect(page.locator('[data-publication-visible-count]')).toHaveText(
      'Total publications: 6'
    );
    await expect(
      page.locator(
        '[data-publication-category]:not([hidden]) [data-publication-record]:not([hidden])'
      )
    ).toHaveCount(6);
  });

  test('renders evidence, structured data, and an accessible BibTeX action on a featured detail route', async ({
    context,
    page
  }, testInfo) => {
    if (testInfo.project.name === 'chromium') {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    }
    await page.goto('/publications/uc-prun/');

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Uc-PrUn: Uncertainty-Calibrated Machine Unlearning using Vision-Language Models for Clinical Decision Support'
      })
    ).toBeVisible();
    const citations = page.locator('[data-citation-metric]');
    await expect(citations).toHaveText(/Citations\s*\d+/);
    await expect(citations.locator('a')).toHaveCount(0);
    await expect(
      page.locator('.publication-detail__hashtags a').first()
    ).toHaveCSS('text-decoration-line', 'none');
    await expect(page.locator('[data-publication-detail]')).toContainText(
      '2026'
    );
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
      'content',
      'article'
    );
    await expect(
      page.locator('[data-publication-detail] details').filter({
        has: page.getByText('Abstract', { exact: true })
      })
    ).toHaveAttribute('open', '');
    const citationTags = await page
      .locator('meta[name^="citation_"]')
      .evaluateAll((tags) =>
        tags.map((tag) => ({
          content: tag.getAttribute('content'),
          name: tag.getAttribute('name')
        }))
      );
    expect(citationTags).toEqual([
      {
        content:
          'Uc-PrUn: Uncertainty-Calibrated Machine Unlearning using Vision-Language Models for Clinical Decision Support',
        name: 'citation_title'
      },
      { content: 'Farhan Sheth', name: 'citation_author' },
      { content: 'Mohd Mujtaba Akhtar', name: 'citation_author' },
      { content: 'Girish', name: 'citation_author' },
      { content: 'Muskaan Singh', name: 'citation_author' },
      { content: 'Alexander Davey', name: 'citation_author' },
      { content: '2026', name: 'citation_publication_date' },
      {
        content: 'ACM Transactions on Computing for Healthcare',
        name: 'citation_journal_title'
      },
      { content: '10.1145/3820497', name: 'citation_doi' }
    ]);
    const scholarlyArticle = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) =>
        scripts
          .map((script) => JSON.parse(script.textContent ?? 'null'))
          .find((data) => data?.['@type'] === 'ScholarlyArticle')
      );
    expect(scholarlyArticle.author[0]).toMatchObject({
      '@id': 'https://farhansheth.com/#person',
      '@type': 'Person',
      name: 'Farhan Sheth'
    });
    await page.getByRole('button', { name: 'Copy BibTeX' }).click();
    await expect(page.locator('[data-bibtex-status]')).toHaveText(
      /BibTeX copied\.|Copy unavailable; copy manually\./
    );
    expect(
      await page
        .locator('script[type="application/ld+json"]')
        .evaluateAll(
          (scripts) =>
            scripts.filter((script) =>
              script.textContent?.includes('ScholarlyArticle')
            ).length
        )
    ).toBe(1);
    await expect(
      page.getByText('Related papers', { exact: false })
    ).toHaveCount(0);

    const report = await new AxeBuilder({ page }).analyze();
    expect(
      report.violations.filter(
        ({ impact }) => impact === 'serious' || impact === 'critical'
      )
    ).toEqual([]);
  });

  test('keeps detail return navigation distinct and preprint bibliography factual', async ({
    page
  }) => {
    await page.goto('/publications/herald/');

    const back = page.getByRole('link', { name: 'Back to publications' });
    await expect(back).toBeVisible();
    await back.focus();
    await expect(back).toBeFocused();
    await back.press('Enter');
    await expect(page).toHaveURL('/publications/');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Publications' })
    ).toBeVisible();

    await page.goto('/publications/herald/');
    await expect(page.getByText('TLDR', { exact: true })).toBeVisible();
    await expect(
      page.getByText(
        'HERALD protects selected sensitive tokens with client-side deterministic ciphertext while preserving context and downstream clinical utility.'
      )
    ).toHaveCount(1);
    await expect(page.locator('[data-publication-detail] details')).toHaveCount(
      2
    );
    const bibtex = await page
      .getByRole('button', { name: 'Copy BibTeX' })
      .getAttribute('data-bibtex-value');
    expect(bibtex).toMatch(/^@misc\{/);
    expect(bibtex).not.toContain('booktitle');
    expect(bibtex).toContain('eprint = {2606.03399}');
  });

  test('keeps publication catalog abstracts collapsed by default', async ({
    page
  }) => {
    await page.goto('/publications/');
    const abstracts = page
      .locator('[data-publication-record] details')
      .filter({ has: page.getByText('Abstract', { exact: true }) });
    expect(await abstracts.count()).toBeGreaterThan(0);
    expect(
      await abstracts.evaluateAll((details) =>
        details.every((details) => !details.hasAttribute('open'))
      )
    ).toBe(true);
  });

  test('preserves an applied catalog query through the visible detail return path', async ({
    page
  }) => {
    await page.goto('/publications/?q=herald&sort=title');

    const detailLink = page.getByRole('link', {
      name: /^Selective Token-Level Cryptographic Redaction/
    });
    await expect(detailLink).toHaveAttribute(
      'href',
      /return=q%3Dherald%26sort%3Dtitle/
    );
    await detailLink.click();
    await expect(page).toHaveURL(/return=q%3Dherald%26sort%3Dtitle/);

    await page.getByRole('link', { name: 'Back to publications' }).click();
    await expect(page).toHaveURL('/publications/?q=herald&sort=title');
    await expect(
      page.getByText('Total publications: 1', { exact: true })
    ).toBeVisible();
  });

  test('preserves an incoming category filter through the visible detail return path', async ({
    page
  }) => {
    await page.goto('/publications/?category=Healthcare%20%26%20Clinical%20AI');

    const detailLink = page.getByRole('link', {
      name: /^Uc-PrUn: Uncertainty-Calibrated Machine Unlearning/
    });
    await expect(detailLink).toHaveAttribute(
      'href',
      /return=category%3DHealthcare%2B%2526%2BClinical%2BAI/
    );
    await detailLink.click();
    await page.getByRole('link', { name: 'Back to publications' }).click();

    await expect(page).toHaveURL(
      '/publications/?category=Healthcare+%26+Clinical+AI'
    );
    await expect(page.locator('[data-publication-visible-count]')).toHaveText(
      'Total publications: 2'
    );
  });
});
