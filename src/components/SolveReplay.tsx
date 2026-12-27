import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GameBoard } from './GameBoard';
import { buildReplayGrid, stepIntervalMs, REPLAY_TIMING } from '../logic/replay';
import type { ReplayMark, ReplayTiming } from '../logic/replay';

interface SolveReplayProps {
  sequence: ReplayMark[];
  width: number;
  height: number;
  timing?: ReplayTiming;
  // Watch Again is an explicit request for the animation, so it overrides the
  // reduced-motion preference. The automatic replay does not.
  forcePlay?: boolean;
  onFinished: () => void;
  /**
   * Where to draw the status line and Skip button. The game page passes a slot
   * in its header, so the replay takes no space from the board: the board
   * keeps its size from play to replay and back. Null while that slot is
   * mounting (nothing is drawn); left out, they are drawn under the board.
   */
  controlsContainer?: HTMLElement | null;
}

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function SolveReplay({
  sequence,
  width,
  height,
  timing = REPLAY_TIMING,
  forcePlay = false,
  onFinished,
  controlsContainer,
}: SolveReplayProps) {
  const [step, setStep] = useState(0);

  // Keep the callback out of the effect's deps so changing it can't restart the replay
  const onFinishedRef = useRef(onFinished);
  useLayoutEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  // Nothing to watch, or motion the player didn't ask for
  const skip = sequence.length === 0 || (!forcePlay && prefersReducedMotion());

  useEffect(() => {
    if (skip) {
      onFinishedRef.current();
      return;
    }

    const interval = stepIntervalMs(sequence.length, timing);
    let frame = 0;
    let holdTimer = 0;
    let startedAt: number | null = null;

    // Drive off elapsed time rather than one timer per mark: no drift, and it
    // still keeps up when the interval is shorter than a frame.
    const tick = (now: number) => {
      if (startedAt === null) startedAt = now;
      const reached = Math.min(sequence.length, Math.floor((now - startedAt) / interval));
      setStep(reached);

      if (reached >= sequence.length) {
        holdTimer = window.setTimeout(() => onFinishedRef.current(), timing.holdMs);
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    // The first tick draws step 0, which also rewinds a restarted replay
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      if (holdTimer) clearTimeout(holdTimer);
    };
  }, [skip, sequence, timing]);

  const grid = useMemo(
    () => buildReplayGrid(width, height, sequence, step),
    [width, height, sequence, step]
  );

  if (skip) return null;

  const controls = (
    <div className="shrink-0 flex items-center justify-center gap-2">
      <p className="text-xs text-gray-600" role="status">
        Replaying your solve…
      </p>
      <button
        onClick={() => onFinished()}
        className="px-2 py-0.5 text-xs bg-white text-gray-700 font-semibold rounded border border-gray-300 hover:bg-gray-50 transition-colors select-none"
      >
        Skip
      </button>
    </div>
  );

  return (
    <div
      className="flex-1 min-h-0 w-full flex flex-col items-center"
      style={{ '--replay-fade-ms': `${timing.fadeMs}ms` } as React.CSSProperties}
    >
      <GameBoard displayGrid={grid} interactive={false} />
      {controlsContainer === undefined
        ? controls
        : controlsContainer && createPortal(controls, controlsContainer)}
    </div>
  );
}
