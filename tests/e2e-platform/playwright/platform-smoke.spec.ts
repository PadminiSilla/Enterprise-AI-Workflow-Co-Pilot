import { expect, test } from '@playwright/test';

test('enterprise console first viewport renders the operating platform', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toBeVisible();
  await expect(page.locator('body')).toContainText(/Enterprise|Workflow|Copilot|Platform/i);
});
