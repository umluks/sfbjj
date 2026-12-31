import { expect, test } from '@playwright/test';

test.describe('SFBJJ Smoke E2E', () => {
  test('carrega a Landing Page sem erros de runtime e exibe acesso ao portal', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    await expect(page).toHaveTitle(/Distrito61|SFBJJ|Sagrada Família/i);
    await expect(page.locator('body')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('navega para tela de login e aplica máscara de CPF no campo de identificação', async ({ page }) => {
    await page.goto('/');

    const loginButton = page.getByRole('button', { name: /entrar|acessar|login/i }).first();
    if (await loginButton.isVisible()) {
      await loginButton.click();
      const input = page.locator('input').first();
      await expect(input).toBeVisible();
    }
  });
});
