import { expect, test } from '@playwright/test';

const artifacts = '/opt/cursor/artifacts/screenshots';

test('trading floor opens a long and records the fill', async ({ page }) => {
  await page.goto('/trading-academy/#/floor');
  await expect(page.getByRole('heading', { name: 'Trading Floor' })).toBeVisible();
  await expect(page.locator('.chart canvas').first()).toBeVisible();
  const closeCents = Number(await page.getByTestId('last-close').getAttribute('data-cents'));
  await page.getByLabel('Stop').fill(((closeCents * 0.992) / 100).toFixed(2));
  await page.getByLabel('Target').fill(((closeCents * 1.008) / 100).toFixed(2));
  await page.getByRole('button', { name: 'Open long' }).click();
  await expect(page.getByTestId('position-side')).toHaveText('LONG');
  await expect(page.getByTestId('position-entry')).toBeVisible();
  await page.screenshot({ path: `${artifacts}/trading-floor-long.png`, fullPage: true });

  for (let i = 0; i < 80; i++) {
    await page.getByRole('tab', { name: 'Geschiedenis' }).click();
    if (await page.getByTestId('trade-row').count()) break;
    await page.getByRole('tab', { name: 'Positie' }).click();
    await page.getByRole('button', { name: 'Volgende candle' }).click();
  }
  await page.getByRole('tab', { name: 'Geschiedenis' }).click();
  await expect(page.getByTestId('trade-row')).toContainText('LONG');
});

test('short scenario says the stop goes above the entry', async ({ page }) => {
  await page.addInitScript(() => {
    const scenarios: Record<string, { score: number; r: number; passed: boolean }> = {};
    for (let i = 1; i <= 9; i++) {
      scenarios[`btc-${String(i).padStart(2, '0')}`] = { score: 80, r: 1, passed: true };
    }
    localStorage.setItem(
      'trading-academy.v1',
      JSON.stringify({
        drills: { s1: true, s2: true, s3: true, s4: true, s5: true },
        scenarios,
      }),
    );
  });
  await page.goto('/trading-academy/#/scenario/btc-10');
  await expect(page.getByRole('heading', { name: 'Scherpe dip' })).toBeVisible();
  await expect(page.getByTestId('task')).toContainText('SHORT');
  await expect(page.getByTestId('task')).toContainText('BOVEN');
  const closeCents = Number(await page.getByTestId('last-close').getAttribute('data-cents'));
  await page.getByLabel('Stop').fill(((closeCents * 1.02) / 100).toFixed(2));
  await page.getByLabel('Target').fill(((closeCents * 0.96) / 100).toFixed(2));
  await expect(page.getByRole('button', { name: 'Short' })).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: `${artifacts}/short-scenario.png`, fullPage: true });
  await page.getByRole('button', { name: 'Plan vastleggen' }).click();
  await page.getByRole('button', { name: 'Stap' }).click();
  const side = page.getByTestId('position-side');
  if (await side.isVisible()) await expect(side).toHaveText('SHORT');
});
