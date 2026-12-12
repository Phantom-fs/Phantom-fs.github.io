import { expect, test } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('home reading columns share section styles and release sticky titles on phones', async ({
  page
}) => {
  await page.route('https://mapmyvisitors.com/**', (route) =>
    route.fulfill({ body: '', contentType: 'application/javascript' })
  );
  await page.setViewportSize({ width: 1360, height: 850 });
  await page.goto('/');
  const headings = page.locator('.home-section-heading');
  await expect(headings).toHaveCount(4);
  const styles = await headings.evaluateAll((elements) =>
    elements.map((el) => {
      const p = getComputedStyle(el.querySelector('p')!);
      return [
        p.fontFamily,
        p.fontSize,
        p.lineHeight,
        p.color,
        getComputedStyle(el.querySelector('h2')!).color
      ];
    })
  );
  for (const style of styles) expect(style).toEqual(styles[0]);
  const first = page.locator('[data-home-pick]').first();
  const title = page.locator('.editorial-picks__heading');
  await expect(title).toHaveCSS('position', 'sticky');
  expect((await first.boundingBox())!.x).toBeGreaterThan(
    (await title.boundingBox())!.x
  );
  await page
    .locator('.editorial-picks')
    .evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top + 140));
  await expect(title).toBeInViewport();
  await expect(page.getByRole('link', { name: 'RSS feed' })).toHaveCount(0);
  await expect(
    title.getByRole('link', { name: 'All publications' })
  ).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(title).toHaveCSS('position', 'static');
  expect((await first.boundingBox())!.x).toBeCloseTo(
    (await title.boundingBox())!.x,
    0
  );
});

test('Scholar subject links lead to their groups and individual papers open the original figures', async ({
  page
}) => {
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.goto('/overview/');
  await expect(
    page.getByRole('link', { name: 'All publications' })
  ).toHaveCount(0);
  await expect(page.locator('.overview-opening')).not.toContainText(
    'Seeking prospective advisors'
  );
  await expect(
    page.locator(
      '[aria-labelledby="overview-news-title"] .overview-section__heading p'
    )
  ).toHaveCount(0);
  const subjects = page
    .getByRole('navigation', { name: 'Jump to publications by research area' })
    .getByRole('link');
  await expect(subjects).toHaveCount(6);
  const link = subjects.nth(2);
  const id = await link.getAttribute('href');
  const group = page.locator(id!);
  await link.click();
  await expect(group.locator('h3')).toBeInViewport();
  await group.getByRole('link').first().click();
  const trigger = page.locator(
    '[data-publication-detail] [data-publication-figure]'
  );
  await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Publication figure' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-figure-image]')).toHaveAttribute(
    'src',
    new URL((await trigger.getAttribute('href'))!, page.url()).href
  );
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
