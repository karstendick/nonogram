import { useGameStore } from '../store/gameStore';
import { InteractionMode } from '../types';

export function ModeToggle() {
  const { currentMode, setMode } = useGameStore();

  return (
    <div className="flex landscape:flex-col gap-2 p-1.5 bg-gray-100 rounded-lg">
      <button
        onClick={() => setMode(InteractionMode.MarkEmpty)}
        className={`
          flex-1 aspect-square max-h-[22dvh] landscape:flex-none landscape:w-20 landscape:h-20 rounded-md text-4xl font-bold transition-colors flex items-center justify-center select-none
          ${
            currentMode === InteractionMode.MarkEmpty
              ? 'bg-gray-800 text-white'
              : 'bg-white text-gray-400 hover:bg-gray-50'
          }
        `}
        aria-label="Mark empty mode"
      >
        ×
      </button>
      <button
        onClick={() => setMode(InteractionMode.Fill)}
        className={`
          flex-1 aspect-square max-h-[22dvh] landscape:flex-none landscape:w-20 landscape:h-20 rounded-md text-4xl font-bold transition-colors flex items-center justify-center select-none
          ${
            currentMode === InteractionMode.Fill
              ? 'bg-gray-800 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }
        `}
        aria-label="Fill mode"
      >
        ■
      </button>
    </div>
  );
}
