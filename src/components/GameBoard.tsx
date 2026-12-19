import { useLayoutEffect, useRef, useState } from 'react';
import { Grid } from './Grid';
import { useGameStore } from '../store/gameStore';
import { CellState } from '../types';
import { boardGeometry, fitCellSize, MIN_CELL, rowCluesTextWidth } from '../logic/boardFit';

/** Cell size used before the board's space has been measured (and in jsdom). */
const UNMEASURED_CELL = 22;

/**
 * The size of an element's content box, kept current as it changes — on
 * rotation, on folding or unfolding, or when the window is resized.
 */
function useElementSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

interface GameBoardProps {
  // Replay passes the grid to draw; normal play draws the player's own grid
  displayGrid?: CellState[][];
  interactive?: boolean;
}

/**
 * Widens a completed clue's tap target: from the grid's edge out to the edge
 * of the board's area (left of a row clue, above a column clue). With larger
 * cells there is room around the clues, and a tap just past the numbers used
 * to land on nothing. It is a child of the clue, so a tap or hover on it is
 * one on the clue. The board's area clips it, so it never adds scrolling.
 */
function ClueHitArea({ side, gap }: { side: 'row' | 'column'; gap: number }) {
  const style: React.CSSProperties =
    side === 'row'
      ? { top: 0, bottom: 0, right: -gap, left: '-100vw' }
      : { left: 0, right: 0, bottom: -gap, top: '-100vh' };
  return <span aria-hidden="true" data-clue-hit-area={side} className="absolute" style={style} />;
}

export function GameBoard({ displayGrid, interactive = true }: GameBoardProps) {
  const { currentPuzzle, playerGrid: storeGrid, markMultipleCells } = useGameStore();
  const playerGrid = displayGrid ?? storeGrid;
  const areaRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const area = useElementSize(areaRef);

  const shape = currentPuzzle && {
    width: currentPuzzle.width,
    height: currentPuzzle.height,
    rowClues: currentPuzzle.rowClues,
    maxColClues: Math.max(...currentPuzzle.columnClues.map((clue) => clue.length)),
  };
  const estimate = shape && area ? fitCellSize(shape, area) : UNMEASURED_CELL;

  // fitCellSize estimates the clues' size from their font. If the rendered
  // board still comes out larger than its space, step the cell down until it
  // fits. The correction belongs to one space and one puzzle: a new size or a
  // new puzzle starts again from the estimate.
  const fitKey = `${area?.width}x${area?.height}:${currentPuzzle?.id}`;
  const [correction, setCorrection] = useState({ key: fitKey, steps: 0 });
  const steps = correction.key === fitKey ? correction.steps : 0;
  const cell = Math.max(MIN_CELL, estimate - steps);

  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!area || !board || cell <= MIN_CELL) return;
    if (board.offsetWidth > area.width || board.offsetHeight > area.height) {
      setCorrection({ key: fitKey, steps: steps + 1 });
    }
  }, [area, cell, fitKey, steps]);

  if (!currentPuzzle) {
    return <div className="text-gray-600">No puzzle loaded</div>;
  }

  const { rowClues, columnClues, width, height } = currentPuzzle;

  // Check if a row is complete
  const isRowComplete = (rowIndex: number): boolean => {
    const row = playerGrid[rowIndex];
    const solution = currentPuzzle.solution[rowIndex];

    for (let col = 0; col < width; col++) {
      const playerFilled = row[col] === CellState.Filled;
      const solutionFilled = solution[col];
      if (playerFilled !== solutionFilled) {
        return false;
      }
    }
    return true;
  };

  // Check if a column is complete
  const isColComplete = (colIndex: number): boolean => {
    for (let row = 0; row < height; row++) {
      const playerFilled = playerGrid[row][colIndex] === CellState.Filled;
      const solutionFilled = currentPuzzle.solution[row][colIndex];
      if (playerFilled !== solutionFilled) {
        return false;
      }
    }
    return true;
  };

  // Handle clicking a completed row clue
  const handleRowClueClick = (rowIndex: number) => {
    if (!interactive || !isRowComplete(rowIndex)) return;

    // Find all empty cells in this row
    const cellsToMark = [];
    for (let col = 0; col < width; col++) {
      if (playerGrid[rowIndex][col] === CellState.Empty) {
        cellsToMark.push({ row: rowIndex, col, state: CellState.MarkedEmpty });
      }
    }

    if (cellsToMark.length > 0) {
      markMultipleCells(cellsToMark);
    }
  };

  // Handle clicking a completed column clue
  const handleColClueClick = (colIndex: number) => {
    if (!interactive || !isColComplete(colIndex)) return;

    // Find all empty cells in this column
    const cellsToMark = [];
    for (let row = 0; row < height; row++) {
      if (playerGrid[row][colIndex] === CellState.Empty) {
        cellsToMark.push({ row, col: colIndex, state: CellState.MarkedEmpty });
      }
    }

    if (cellsToMark.length > 0) {
      markMultipleCells(cellsToMark);
    }
  };

  const maxColClues = shape?.maxColClues ?? 0;
  const g = boardGeometry(cell);
  const rowCluesWidth = rowCluesTextWidth(rowClues, g) + g.gap;
  const clueText = { fontSize: `${g.clueFont}px`, lineHeight: `${g.colClueSlot - 2}px` };

  return (
    // The area fills whatever space the page gives the board and is what gets
    // measured; m-auto centres the board without clipping it when it scrolls.
    <div ref={areaRef} className="flex-1 w-full min-h-0 min-w-0 flex overflow-auto">
      <div
        ref={boardRef}
        className={`m-auto shrink-0 bg-gray-50 ${g.padding > 4 ? 'rounded-lg' : 'rounded-none'}`}
        style={{ padding: g.padding, ['--cell' as string]: `${cell}px` }}
        data-cell-size={cell}
      >
        {/* Top section: spacer + column clues */}
        <div className="flex" style={{ gap: g.gap, marginBottom: g.gap }}>
          {/* Top-left corner spacer */}
          <div
            className="shrink-0"
            style={{
              width: rowCluesWidth,
            }}
          />
          {/* Column clues */}
          <div
            className="grid gap-0"
            style={{
              gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))`,
            }}
          >
            {columnClues.map((clues, colIndex) => {
              const isComplete = isColComplete(colIndex) && interactive;
              return (
                <div
                  key={colIndex}
                  role={isComplete ? 'button' : undefined}
                  tabIndex={isComplete ? 0 : undefined}
                  onClick={() => handleColClueClick(colIndex)}
                  onKeyDown={(e) => {
                    if (isComplete && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      handleColClueClick(colIndex);
                    }
                  }}
                  className={`relative flex flex-col items-center justify-end select-none ${
                    isComplete ? 'cursor-pointer hover:bg-gray-100 rounded' : ''
                  }`}
                  style={{
                    width: cell,
                    minHeight: maxColClues * g.colClueSlot,
                    gap: 2,
                  }}
                >
                  {isComplete && <ClueHitArea side="column" gap={g.gap} />}
                  {clues.map((clue, idx) => (
                    <div
                      key={idx}
                      className={`font-semibold text-center ${
                        isComplete ? 'text-gray-400 line-through' : 'text-gray-700'
                      }`}
                      style={clueText}
                    >
                      {clue}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom section: row clues + grid */}
        <div className="flex" style={{ gap: g.gap }}>
          {/* Row clues */}
          <div className="flex flex-col gap-0 shrink-0">
            {rowClues.map((clues, rowIndex) => {
              const isComplete = isRowComplete(rowIndex) && interactive;
              return (
                <div
                  key={rowIndex}
                  role={isComplete ? 'button' : undefined}
                  tabIndex={isComplete ? 0 : undefined}
                  onClick={() => handleRowClueClick(rowIndex)}
                  onKeyDown={(e) => {
                    if (isComplete && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      handleRowClueClick(rowIndex);
                    }
                  }}
                  className={`relative flex items-center justify-end select-none ${
                    isComplete ? 'cursor-pointer hover:bg-gray-100 rounded' : ''
                  }`}
                  style={{
                    height: cell,
                    width: rowCluesWidth,
                    gap: g.clueGap,
                    paddingRight: g.gap,
                  }}
                >
                  {isComplete && <ClueHitArea side="row" gap={g.gap} />}
                  {clues.map((clue, idx) => (
                    <div
                      key={idx}
                      className={`font-semibold text-center ${
                        isComplete ? 'text-gray-400 line-through' : 'text-gray-700'
                      }`}
                      style={clueText}
                    >
                      {clue}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Game grid */}
          <Grid displayGrid={displayGrid} interactive={interactive} />
        </div>
      </div>
    </div>
  );
}
