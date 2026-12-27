import { describe, expect, it } from 'vitest';
import {
  boardGeometry,
  boardSize,
  fitCellSize,
  MAX_CELL,
  MIN_CELL,
  rowCluesTextWidth,
} from '../src/logic/boardFit';

const fifteen = {
  width: 15,
  height: 15,
  rowClues: [[4, 1, 3, 2, 1], [14], [2, 5, 1, 2]],
  maxColClues: 5,
};
const five = { width: 5, height: 5, rowClues: [[1, 1, 1], [5]], maxColClues: 3 };

describe('fitCellSize', () => {
  it('gives the largest cell whose board fits', () => {
    // The iPhone Duo's outer screen, less the header and mode toggle
    const area = { width: 382, height: 340 };
    const cell = fitCellSize(fifteen, area);
    const fits = boardSize(fifteen, cell);
    const next = boardSize(fifteen, cell + 1);

    expect(fits.width).toBeLessThanOrEqual(area.width);
    expect(fits.height).toBeLessThanOrEqual(area.height);
    expect(next.width > area.width || next.height > area.height).toBe(true);
  });

  it('is limited by height on a short, wide screen', () => {
    // The iPhone Duo's inner screen on its side, less the header and mode toggle
    const wide = fitCellSize(fifteen, { width: 843, height: 549 });
    const square = fitCellSize(fifteen, { width: 843, height: 843 });
    expect(wide).toBeLessThan(square);
    expect(boardSize(fifteen, wide).height).toBeLessThanOrEqual(549);
  });

  it('fits all but the tallest 15×15 clues on the shortest screen', () => {
    // The iPhone Duo's outer screen on its side, less the header and mode
    // toggle. Seven column clues is about the most a generated 15×15 has.
    const area = { width: 486, height: 332 };
    const tall = { ...fifteen, maxColClues: 7 };
    const board = boardSize(tall, fitCellSize(tall, area));
    expect(board.width).toBeLessThanOrEqual(area.width);
    expect(board.height).toBeLessThanOrEqual(area.height);
  });

  it('never grows past the desktop size', () => {
    expect(fitCellSize(five, { width: 4000, height: 4000 })).toBe(MAX_CELL);
  });

  it('stops at the smallest tappable size and lets the board scroll', () => {
    expect(fitCellSize(fifteen, { width: 100, height: 100 })).toBe(MIN_CELL);
  });

  it('gives small puzzles larger cells than large ones in the same space', () => {
    const area = { width: 390, height: 480 };
    expect(fitCellSize(five, area)).toBeGreaterThan(fitCellSize(fifteen, area));
  });
});

describe('boardGeometry', () => {
  it('spaces row clues wider than the digits of one clue', () => {
    // 4 1 must not read as 41: the gap between numbers is wider than the
    // space between two digits of one number.
    for (let cell = MIN_CELL; cell <= MAX_CELL; cell++) {
      expect(boardGeometry(cell).clueGap).toBeGreaterThanOrEqual(3);
    }
  });

  it('sizes the row clue column from the actual digits', () => {
    const g = boardGeometry(20);
    // Two digits take more room than one, and more numbers take more gaps.
    expect(rowCluesTextWidth([[14]], g)).toBeGreaterThan(rowCluesTextWidth([[4]], g));
    expect(rowCluesTextWidth([[1, 1]], g)).toBeGreaterThan(rowCluesTextWidth([[11]], g));
    // The widest row sets the width.
    expect(rowCluesTextWidth([[1], [1, 2, 3]], g)).toBe(rowCluesTextWidth([[1, 2, 3]], g));
  });

  it('keeps clue text readable', () => {
    expect(boardGeometry(MIN_CELL).clueFont).toBeGreaterThanOrEqual(8);
    expect(boardGeometry(MAX_CELL).clueFont).toBeLessThanOrEqual(14);
  });
});
