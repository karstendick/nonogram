import { test, expect, type Page } from '@playwright/test';
import { decodePuzzleCode } from '../src/logic/puzzleCode';
import { CODES, openPuzzleByCode } from './fixtures';

/**
 * The whole board — grid and clues — has to be on screen, without scrolling,
 * on every device. Cells used to be sized by width alone, so a short, wide
 * screen (a phone on its side, a foldable's inner screen) ran the grid off the
 * bottom. Runs on every project, the iPhone Duo's four views included.
 */

/** Everything the player needs that falls outside the viewport. */
async function offscreen(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const check = (label: string, el: Element | null) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return; // not shown at this size
      if (
        r.left < -0.5 ||
        r.top < -0.5 ||
        r.right > innerWidth + 0.5 ||
        r.bottom > innerHeight + 0.5
      ) {
        out.push(
          `${label} at [${Math.round(r.left)}, ${Math.round(r.top)}, ${Math.round(r.right)}, ${Math.round(r.bottom)}] ` +
            `outside ${innerWidth}×${innerHeight}`
        );
      }
    };
    const board = document.querySelector('[data-cell-size]');
    if (!board) out.push('board not found');
    check('board', board);
    check('grid', document.querySelector('[role="grid"]'));
    check('fill-mode button', document.querySelector('[aria-label="Fill mode"]'));
    check('mark-empty-mode button', document.querySelector('[aria-label="Mark empty mode"]'));
    return out;
  });
}

async function cellSize(page: Page): Promise<number> {
  return Number(await page.locator('[data-cell-size]').getAttribute('data-cell-size'));
}

/** Let a resize reach the ResizeObserver and the board settle. */
async function settle(page: Page) {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  );
}

for (const [name, code] of [
  ['15×15', CODES.medium15],
  ['5×5', CODES.easy5],
] as const) {
  test(`the whole ${name} board fits on screen`, async ({ page }) => {
    await page.goto('/');
    await openPuzzleByCode(page, code);
    await settle(page);

    expect(await offscreen(page)).toEqual([]);

    // The page itself does not scroll: the board was sized to fit, not cut.
    const scroll = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth - innerWidth,
      height: document.documentElement.scrollHeight - innerHeight,
    }));
    expect(scroll).toEqual({ width: 0, height: 0 });

    // Fitting must not shrink cells past what a finger can hit.
    expect(await cellSize(page)).toBeGreaterThanOrEqual(16);
  });
}

test('touch screens keep the mode toggle, at any size', async ({ page, hasTouch }) => {
  // A touch screen has no right-click, so the fill/mark toggle is the only way
  // to mark a cell empty. The iPhone Duo's inner screen is wide and tall
  // enough for the desktop layout, which hid the toggle there.
  test.skip(!hasTouch, 'desktop marks with right-click');

  await page.goto('/');
  await openPuzzleByCode(page, CODES.medium15);
  await expect(page.getByRole('button', { name: 'Fill mode' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Mark empty mode' })).toBeInViewport({ ratio: 1 });
});

test('all of the completion message can be reached', async ({ page }) => {
  // The message is taller than a phone on its side, so there it has to scroll.
  await page.goto('/');
  await openPuzzleByCode(page, CODES.easy5);
  const solution = decodePuzzleCode(CODES.easy5) ?? [];
  for (const [row, cells] of solution.entries()) {
    for (const [col, filled] of cells.entries()) {
      if (filled) await page.locator(`[data-row="${row}"][data-col="${col}"]`).click();
    }
  }
  await page.getByRole('button', { name: 'Skip' }).click();

  for (const part of [
    page.getByRole('button', { name: 'Back to Puzzle Selection' }),
    page.getByRole('heading', { name: 'Puzzle Complete!' }),
  ]) {
    await part.scrollIntoViewIfNeeded();
    await expect(part).toBeInViewport({ ratio: 1 });
  }
});

test.describe('iPhone Duo: folding and rotating mid-game', () => {
  test.skip(({ isMobile }) => !isMobile, 'phones only');

  test('the board refits as the screen changes', async ({ page }) => {
    await page.goto('/');
    await openPuzzleByCode(page, CODES.medium15);

    // Fill a cell, so the game in progress is visibly the same one throughout.
    await page.getByRole('button', { name: 'Fill mode' }).click();
    const cell = page.getByRole('gridcell').first();
    await cell.click();

    // outer portrait → unfold → rotate → rotate back → fold → outer landscape
    const views = [
      { width: 382, height: 580 },
      { width: 669, height: 867 },
      { width: 951, height: 585 },
      { width: 669, height: 867 },
      { width: 382, height: 580 },
      { width: 594, height: 368 },
    ];
    for (const view of views) {
      await page.setViewportSize(view);
      await settle(page);
      expect(await offscreen(page), `at ${view.width}×${view.height}`).toEqual([]);
    }

    await expect(cell.locator('div')).toHaveCount(1); // still filled
  });
});
