import { expect, test } from '@playwright/test';

const artifacts = '/opt/cursor/artifacts';

test('completing drill S1 raises XP and level', async ({ page }) => {
  await page.goto('/trading-academy/');
  await expect(page.getByTestId('career-chip')).toContainText('L1');
  await expect(page.getByTestId('career-chip')).toContainText('0 XP');

  await page.getByRole('link', { name: /Orders en stop/ }).click();
  await expect(page.getByTestId('task')).toContainText(/long/i);
  await expect(page.getByTestId('position-side')).toHaveText('LONG');
  const swing = Number(await page.getByTestId('swing').getAttribute('data-cents'));
  await page.getByLabel('Stop').fill(((swing * 0.995) / 100).toFixed(2));
  await expect(page.getByTestId('stop-feedback')).toContainText('Swing');
  await page.getByRole('button', { name: 'Bevestig stop' }).click();

  await expect(page.getByTestId('drill-xp')).toContainText('level 2');
  await expect(page.getByTestId('drill-xp')).toContainText('50 XP');
  await expect(page.getByTestId('career-chip')).toContainText('L2');
  await expect(page.getByTestId('career-chip')).toContainText('50 XP');
  await page.screenshot({ path: `${artifacts}/level-unlock.png`, fullPage: true });

  await page.getByTestId('career-chip').click();
  await expect(page.getByRole('heading', { name: 'Loopbaan' })).toBeVisible();
  await expect(page.getByTestId('career-level')).toHaveText('2');
  await expect(page.getByTestId('career-xp')).toHaveText('50');
  await expect(page.getByTestId('level-task')).toContainText('LONG');
  await expect(page.getByTestId('level-1')).toHaveAttribute('data-state', 'done');
  await expect(page.getByTestId('level-2')).toHaveAttribute('data-state', 'current');
  await expect(page.getByTestId('level-5')).toHaveAttribute('data-state', 'locked');
  await expect(page.getByTestId('level-5')).toContainText('SHORT');
  await expect(page.getByTestId('level-unlock')).toContainText('Level 2 staat open');
  await page.screenshot({ path: `${artifacts}/career-screen.png`, fullPage: true });

  await page.getByRole('link', { name: 'Trading Floor' }).click();
  await expect(page.getByRole('heading', { name: 'Trading Floor' })).toBeVisible();
  await expect(page.getByTestId('task')).toContainText('LONG');
  await expect(page.getByTestId('task')).toContainText('level 5');
  await expect(page.getByRole('button', { name: /Short/ })).toBeDisabled();
  await expect(page.getByRole('radio', { name: /Limit/ })).toBeDisabled();
  await expect(page.getByRole('radio', { name: '2× · level 7' })).toBeDisabled();
  await page.screenshot({ path: `${artifacts}/trading-floor.png`, fullPage: true });
});
