import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('accessibility', () => {
  test('idle state has no axe violations', async ({ page }) => {
    await page.goto('/');
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations).toEqual([]);
  });

  test('guessing state has no axe violations', async ({ page }) => {
    await page.goto('/');

    const playBtn = page.getByRole('button', { name: /play tone \(hold\)/i });
    await playBtn.dispatchEvent('pointerdown', { pointerId: 1, button: 0 });
    await page.waitForTimeout(50);
    await playBtn.dispatchEvent('pointerup', { pointerId: 1, button: 0 });

    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations).toEqual([]);
  });

  test('revealed state has no axe violations', async ({ page }) => {
    await page.goto('/');

    const playBtn = page.getByRole('button', { name: /play tone \(hold\)/i });
    await playBtn.dispatchEvent('pointerdown', { pointerId: 1, button: 0 });
    await page.waitForTimeout(50);
    await playBtn.dispatchEvent('pointerup', { pointerId: 1, button: 0 });

    const lowThumb = page.getByRole('slider').first();
    await lowThumb.focus();
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button', { name: 'Submit' }).click();

    await expect(page.getByRole('button', { name: /next round/i })).toBeVisible();

    // Wait for stats panel fly/tween animations (fly: 400ms, tweened: 600ms) to settle
    // before auditing — axe checks contrast on the current opacity, not the steady-state.
    await page.waitForTimeout(800);

    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations).toEqual([]);
  });
});
