import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { isGeneratedPuzzle } from '../logic/randomPuzzle';
import { generationService } from '../logic/generation/service';
import { SolveStats } from './SolveStats';
import { levelById } from '../logic/generation/levels';
import type { Puzzle } from '../types';

interface CompletionModalProps {
  onBackToSelection: () => void;
  onPlayAnother: (puzzle: Puzzle) => void;
  onWatchReplay: () => void;
  // False when there's nothing to watch: an empty log, or a save from before
  // the replay feature shipped
  canWatchReplay: boolean;
}

export function CompletionModal({
  onBackToSelection,
  onPlayAnother,
  onWatchReplay,
  canWatchReplay,
}: CompletionModalProps) {
  const { isComplete, moves, currentPuzzle, lastLevelId, lastSize } = useGameStore();
  const [isAdmiring, setIsAdmiring] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isComplete || isAdmiring) return null;

  // Only generated puzzles can be re-rolled — pre-made puzzles have no "more like this"
  const canPlayAnother = isGeneratedPuzzle(currentPuzzle);

  const handleAdmire = () => {
    setIsAdmiring(true);
  };

  /**
   * This is the moment background generation is for: the next puzzle has been
   * generating in a worker since the last one was handed out, so "Play Another"
   * usually returns instantly rather than making the player wait again.
   */
  const handlePlayAnother = () => {
    setIsGenerating(true);
    void generationService.take(lastSize, lastLevelId).then((result) => {
      setIsGenerating(false);
      if (result) onPlayAnother(result.puzzle);
    });
  };

  return (
    // m-auto centres the panel but, unlike items-center, lets all of it scroll
    // into view on a screen shorter than it is.
    <div className="fixed inset-0 bg-black bg-opacity-50 flex overflow-y-auto z-50 p-4">
      <div className="m-auto bg-white rounded-lg shadow-xl p-6 sm:p-8 max-w-md w-full animate-scale-in">
        {/* Celebration emoji */}
        <div className="text-6xl text-center mb-4">🎉</div>

        {/* Success message */}
        <h2 className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-2">
          Puzzle Complete!
        </h2>

        <SolveStats moves={moves} rating={currentPuzzle?.rating} />

        {/* Action buttons */}
        <div className="flex flex-col gap-3">
          {canPlayAnother && (
            <button
              onClick={handlePlayAnother}
              disabled={isGenerating}
              className={`w-full font-semibold py-3 px-6 rounded-lg transition-colors ${
                isGenerating
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-purple-600 text-white hover:bg-purple-700'
              }`}
            >
              {isGenerating
                ? 'Generating…'
                : `Play Another (${levelById(lastLevelId).name} ${lastSize}×${lastSize})`}
            </button>
          )}
          {canWatchReplay && (
            <button
              onClick={onWatchReplay}
              disabled={isGenerating}
              className="w-full bg-indigo-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              Watch Again
            </button>
          )}
          <button
            onClick={handleAdmire}
            disabled={isGenerating}
            className="w-full bg-gray-800 text-white font-semibold py-3 px-6 rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            Admire Puzzle
          </button>
          <button
            onClick={onBackToSelection}
            disabled={isGenerating}
            className="w-full bg-white text-gray-700 font-semibold py-3 px-6 rounded-lg border-2 border-gray-300 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Back to Puzzle Selection
          </button>
        </div>
      </div>
    </div>
  );
}
