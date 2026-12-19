import { test, expect } from '@playwright/test';
import { CODES, openPuzzleByCode } from './fixtures';

test.describe('Large Puzzle Mobile Tests', () => {
  test('15x15 puzzle should fit on screen with touch-friendly cells on mobile', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');

    await openPuzzleByCode(page, CODES.medium15);

    // Wait for game board to load - wait for actual cells to appear
    const cells = page.getByRole('gridcell');
    await expect(cells.first()).toBeVisible({ timeout: 10000 });

    // Take screenshot
    if (isMobile) {
      await page.screenshot({
        path: `screenshots/large-puzzle-15x15-${test.info().project.name}.png`,
        fullPage: true,
      });
    }

    // Verify cell count
    const cellCount = await cells.count();
    expect(cellCount).toBe(225); // 15x15

    // Check first cell size
    const firstCell = cells.first();
    await expect(firstCell).toBeVisible();
    const box = await firstCell.boundingBox();

    expect(box).not.toBeNull();
    if (!box) return;

    // Cells are sized to fit the whole puzzle on screen (see
    // board-fits-screen.spec.ts), but never below a tappable 16px.
    if (isMobile) {
      expect(box.width).toBeGreaterThanOrEqual(16);
      expect(box.height).toBeGreaterThanOrEqual(16);
      const last = await cells.last().boundingBox();
      const viewport = page.viewportSize();
      expect(last).not.toBeNull();
      if (last && viewport) {
        expect(last.x + last.width).toBeLessThanOrEqual(viewport.width);
        expect(last.y + last.height).toBeLessThanOrEqual(viewport.height);
      }
    }

    // Cells should be square
    expect(box.width).toBe(box.height);
  });
});
