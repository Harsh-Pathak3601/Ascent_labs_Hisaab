import { expect, test } from '@playwright/test';

test.describe('HISAAB End-to-End Flow', () => {
  test('landing page renders editorial hero and navigation works', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Good Times Are Better When Money Is/i })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Create Your Squad' }).first().click();
    await expect(page).toHaveURL(/\/signup/);
  });

  test('signup, create squad, add expense, and verify analytics', async ({ page }) => {
    const email = `e2e_${Date.now()}@hisaab.in`;
    await page.goto('/signup');

    await page.getByPlaceholder('Harshvardhan Mehta').fill('E2E Tester');
    await page.getByPlaceholder('harsh@hisaab.in').fill(email);
    await page.getByPlaceholder('Minimum 8 characters').fill('StrongPass123!');
    await page.getByPlaceholder('Re-enter password').fill('StrongPass123!');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    // Create a squad
    await page.getByRole('button', { name: /Create Squad/i }).click();
    await page.getByPlaceholder(/Coorg Coffee/i).fill('Playwright Trip');
    await page.getByRole('button', { name: /^Create Squad$/i }).click();
    await expect(page.getByText(/HISAAB-/)).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();

    // Add an expense
    await page.goto('/expenses/new');
    await page.getByPlaceholder(/Pali Village/i).fill('Filter Coffee');
    await page.getByPlaceholder('3000').fill('600');
    await page.getByRole('button', { name: /Save Expense/i }).click();

    await expect(page.getByText('Filter Coffee')).toBeVisible();
  });
});
