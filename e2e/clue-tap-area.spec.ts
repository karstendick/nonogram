import { test, expect, type Page } from '@playwright/test';
import { CODES, openPuzzleByCode } from './fixtures';

/**
 * Tapping a completed clue marks its line's remaining cells empty. The tap
 * target reaches past the numbers: a tap in the space beyond a clue, where
 * fingers often land on larger screens, still counts.
 *
 * In the 15×15 fixture, row 2's clue (4 1 3 2 1) and column 1's (4 2 4 2)
 * each fill all 15 cells with their gaps, so their solutions are known
 * without reading the puzzle.
 */
const ROW = { index: 1, filled: [0, 1, 2, 3, 5, 7, 8, 9, 11, 12, 14], empty: [4, 6, 10, 13] };
const COLUMN = { index: 0, filled: [0, 1, 2, 3, 5, 6, 8, 9, 10, 11, 13, 14], empty: [4, 7, 12] };

const cell = (page: Page, row: number, col: number) =>
  page.locator(`[role="gridcell"][data-row="${row}"][data-col="${col}"]`);

async function fill(page: Page, cells: [number, number][]) {
  const fillMode = page.getByRole('button', { name: 'Fill mode' });
  if (await fillMode.isVisible()) await fillMode.click();
  for (const [row, col] of cells) await cell(page, row, col).click();
}

/** A completed clue, found by its numbers (completed clues are buttons). */
const completedClue = (page: Page, numbers: string) =>
  page.locator('[role="button"]').filter({ hasText: new RegExp(`^${numbers}$`) });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await openPuzzleByCode(page, CODES.medium15);
});

test('a tap just left of a completed row clue marks the row', async ({ page }) => {
  await fill(
    page,
    ROW.filled.map((col) => [ROW.index, col])
  );
  const clue = completedClue(page, '41321');
  await expect(clue).toHaveCount(1);
  const box = (await clue.boundingBox())!;

  // Past the clue, in the board's padding
  await page.mouse.click(box.x - 2, box.y + box.height / 2);

  for (const col of ROW.empty) {
    await expect(cell(page, ROW.index, col)).toHaveText('×');
  }
});

test('a tap just above a completed column clue marks the column', async ({ page }) => {
  await fill(
    page,
    COLUMN.filled.map((row) => [row, COLUMN.index])
  );
  const clue = completedClue(page, '4242');
  await expect(clue).toHaveCount(1);
  const box = (await clue.boundingBox())!;

  // Past the clue, in the board's padding
  await page.mouse.click(box.x + box.width / 2, box.y - 2);

  for (const row of COLUMN.empty) {
    await expect(cell(page, row, COLUMN.index)).toHaveText('×');
  }
});

test('the wider tap area does not cover the grid or make the board scroll', async ({ page }) => {
  await fill(
    page,
    ROW.filled.map((col) => [ROW.index, col])
  );
  // The first empty cell in the completed row still takes a tap of its own
  await cell(page, ROW.index, ROW.empty[0]).click();
  await expect(cell(page, ROW.index, ROW.empty[0]).locator('div')).toHaveCount(1); // filled
  const scroll = await page.evaluate(() => {
    const area = document.querySelector('[data-cell-size]')!.parentElement!;
    return { x: area.scrollWidth - area.clientWidth, y: area.scrollHeight - area.clientHeight };
  });
  expect(scroll).toEqual({ x: 0, y: 0 });
});
