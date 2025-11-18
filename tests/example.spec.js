// @ts-check
import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  console.log('Mulai membuka halaman Playwright...'); // <--- Tambahkan ini
  await page.goto('https://playwright.dev/');

  console.log('Memeriksa judul halaman...'); 
  
  await expect(page).toHaveTitle(/Playwright/);
  
  console.log('Judul Sesuai! Tes Selesai.'); 
});

test('get started link', async ({ page }) => {
  await page.goto('https://playwright.dev/');

  // Click the get started link.
  await page.getByRole('link', { name: 'Get started' }).click();

  // Expects page to have a heading with the name of Installation.
  await expect(page.getByRole('heading', { name: 'Installation' })).toBeVisible();
});
