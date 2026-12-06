import { expect, test } from '@playwright/test';
import { s2Last, s2Stop, s3Answer, s4Support } from '../src/content/drills';

const shots = 'e2e/screenshots';

test('one full spot scenario after the drills', async ({ page }) => {
  await page.goto('/trading-academy/');
  await expect(page.getByText('Geen financieel advies')).toBeVisible();
  await page.screenshot({ path: `${shots}/01-home.png`, fullPage: true });

  await page.getByRole('link', { name: /Orders en stop/ }).click();
  await expect(page.locator('.chart canvas').first()).toBeVisible();
  await page.screenshot({ path: `${shots}/02-drill-s1.png`, fullPage: true });
  const last = Number(await page.getByTestId('last-close').getAttribute('data-cents'));
  await page.getByLabel('Stop (USD)').fill(((last * 0.98) / 100).toFixed(2));
  await page.getByRole('button', { name: 'Bevestig stop' }).click();
  await page.getByRole('link', { name: /Naar S2/ }).click();

  await expect(page.getByRole('heading', { name: 'Position sizing en R' })).toBeVisible();
  await page.screenshot({ path: `${shots}/03-drill-s2.png`, fullPage: true });
  await page.getByRole('radio', { name: '1%' }).check();
  const twoR = s2Last + (s2Last - s2Stop) * 2.4;
  await page.getByLabel('Target (USD)').fill((twoR / 100).toFixed(2));
  await page.getByRole('button', { name: 'Bevestig size' }).click();
  await page.getByRole('link', { name: /Naar S3/ }).click();

  await expect(page.getByRole('heading', { name: 'Trend en range' })).toBeVisible();
  await page.screenshot({ path: `${shots}/04-drill-s3.png`, fullPage: true });
  await page.getByRole('radio', { name: `Grafiek ${s3Answer}` }).check();
  await page.getByRole('button', { name: 'Bevestig' }).click();
  await page.getByRole('link', { name: /Naar S4/ }).click();

  await expect(page.getByRole('heading', { name: 'Support en invalidatie' })).toBeVisible();
  await page.screenshot({ path: `${shots}/05-drill-s4.png`, fullPage: true });
  await page.getByLabel('Stop (USD)').fill(((s4Support * 0.99) / 100).toFixed(2));
  await page.getByRole('button', { name: 'Bevestig stop' }).click();
  await page.getByRole('link', { name: /Naar S5/ }).click();

  await expect(page.getByRole('heading', { name: 'Risk of ruin' })).toBeVisible();
  await page.screenshot({ path: `${shots}/06-drill-s5.png`, fullPage: true });
  await page.getByRole('radio', { name: '1% risk' }).check();
  await page.getByRole('button', { name: 'Bevestig' }).click();

  await page.goto('/trading-academy/#/scenario/btc-01');
  await expect(page.getByRole('heading', { name: 'Rustige uptrend' })).toBeVisible();
  await expect(page.locator('.chart canvas').first()).toBeVisible();
  const closeCents = Number(await page.getByTestId('last-close').getAttribute('data-cents'));
  await page.getByLabel('Stop').fill(((closeCents * 0.92) / 100).toFixed(2));
  await page.getByLabel('Target').fill(((closeCents * 1.16) / 100).toFixed(2));
  await page.screenshot({ path: `${shots}/07-plan.png`, fullPage: true });
  await page.getByRole('button', { name: 'Plan vastleggen' }).click();
  await expect(page.getByRole('button', { name: 'Stap' })).toBeVisible();

  const stepWhileOpen = async () => {
    if (await page.getByRole('heading', { name: 'Review' }).isVisible()) return false;
    const stap = page.getByRole('button', { name: 'Stap' });
    if (!(await stap.isVisible())) return false;
    await stap.click();
    return true;
  };
  for (let i = 0; i < 6; i++) {
    if (!(await stepWhileOpen())) break;
  }
  await page.screenshot({ path: `${shots}/08-replay.png`, fullPage: true });
  for (let i = 0; i < 160; i++) {
    if (await page.getByRole('heading', { name: 'Review' }).isVisible()) break;
    const manual = page.getByRole('button', { name: 'Sluit handmatig' });
    if (i > 12 && (await manual.isVisible()) && (await manual.isEnabled())) {
      await manual.click();
      break;
    }
    if (!(await stepWhileOpen())) break;
  }
  await expect(page.getByRole('heading', { name: 'Review' })).toBeVisible();
  await page.getByRole('radio', { name: 'De stop' }).check();
  await expect(page.getByTestId('total')).toBeVisible();
  await page.screenshot({ path: `${shots}/09-review.png`, fullPage: true });
  await page.getByRole('button', { name: 'Afronden' }).click();
  await expect(page.getByText(/Scenario gehaald|Nog niet gehaald/)).toBeVisible();
});
