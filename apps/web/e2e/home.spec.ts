import { expect, test } from '@playwright/test';

test('public page in demo mode: hero, impact slider, actions, hourly report', async ({ page }) => {
  await page.goto('/?demo=1');
  await expect(page.getByText(/Replay of the live run, recorded 3 Dec 2026/)).toBeVisible();
  await expect(page.getByText('1,800 / 1,800')).toBeVisible();

  await page.getByText('Try a trade size against the pool').click();
  const impact = page.getByTestId('impact');
  await expect(impact).toContainText('impact');
  const before = await impact.textContent();
  await page.getByRole('slider').fill('1500');
  await expect(impact).not.toHaveText(before ?? '');

  await expect(page.locator('ul li', { hasText: 'recentre' }).first()).toBeVisible();
  await expect(page.getByText(/Held in 1,800 of 1,800 blocks/).first()).toBeVisible();
});
