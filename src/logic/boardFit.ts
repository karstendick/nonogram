/**
 * Board sizing: the largest cell that lets the whole board — clues included —
 * fit the space it is given.
 *
 * Cells used to be sized by a single width breakpoint (22px or 40px below
 * 640px wide, 48px above it), which never looked at height. Short, wide
 * screens — a phone on its side, or a foldable's inner screen — got 48px cells
 * and a grid that ran off the bottom of the screen.
 */

/** Largest cell: the size desktop has always used. */
export const MAX_CELL = 48;

/**
 * Smallest cell before the board stops shrinking and scrolls instead. Below
 * this a cell is too small to tap reliably.
 */
export const MIN_CELL = 16;

export interface BoardGeometry {
  cell: number;
  /** Font size of the clue numbers. */
  clueFont: number;
  /** Padding around the whole board. */
  padding: number;
  /** Gap between the clues and the grid. */
  gap: number;
  /**
   * Space between row clue numbers. Wider than the space inside a two-digit
   * number, so 4 1 never reads as 41.
   */
  clueGap: number;
  /** Height of one column clue number, gap included. */
  colClueSlot: number;
}

/** Every board dimension, derived from the cell size so they scale together. */
export function boardGeometry(cell: number): BoardGeometry {
  const roomy = cell >= 40;
  const clueFont = Math.min(14, Math.max(8, Math.round(cell * 0.3)));
  const clueGap = Math.max(3, Math.round(clueFont * 0.45));
  return {
    cell,
    clueFont,
    padding: roomy ? 16 : cell >= 24 ? 4 : 2,
    gap: roomy ? 8 : 2,
    clueGap,
    colClueSlot: Math.ceil(clueFont * 1.2) + 2,
  };
}

export interface PuzzleShape {
  width: number;
  height: number;
  rowClues: number[][];
  maxColClues: number;
}

/** Width of one semibold digit, in em; generous, so a clue is never clipped. */
const DIGIT_EM = 0.7;

/**
 * Width of the row clue column: the widest row's numbers, at their actual
 * digit counts, with clueGap between them. Reserving two digits for every
 * number wasted most of this column on puzzles whose clues are mostly 1–9.
 */
export function rowCluesTextWidth(rowClues: number[][], g: BoardGeometry): number {
  let widest = 0;
  for (const row of rowClues) {
    const digits = row.reduce((sum, clue) => sum + String(clue).length, 0);
    widest = Math.max(widest, digits * DIGIT_EM * g.clueFont + (row.length - 1) * g.clueGap);
  }
  return Math.ceil(widest);
}

/** The space a board takes at a given cell size. */
export function boardSize(shape: PuzzleShape, cell: number): { width: number; height: number } {
  const g = boardGeometry(cell);
  const rowCluesWidth = rowCluesTextWidth(shape.rowClues, g) + g.gap;
  const colCluesHeight = shape.maxColClues * g.colClueSlot + g.gap;
  return {
    width: 2 * g.padding + rowCluesWidth + g.gap + shape.width * cell,
    height: 2 * g.padding + colCluesHeight + g.gap + shape.height * cell,
  };
}

/**
 * The largest whole-pixel cell, from MIN_CELL to MAX_CELL, whose board fits
 * the available space. Returns MIN_CELL when even that does not fit: the
 * board then scrolls rather than shrinking past what a finger can hit.
 */
export function fitCellSize(
  shape: PuzzleShape,
  available: { width: number; height: number }
): number {
  for (let cell = MAX_CELL; cell > MIN_CELL; cell--) {
    const size = boardSize(shape, cell);
    if (size.width <= available.width && size.height <= available.height) {
      return cell;
    }
  }
  return MIN_CELL;
}
