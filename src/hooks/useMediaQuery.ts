import { useEffect, useState } from 'react';

/**
 * The game page's full desktop layout, as a media query. Keep in step with
 * the `roomy` screen in tailwind.config.js and the #root rule in index.css.
 */
export const ROOMY_MEDIA = '(min-width: 640px) and (min-height: 700px) and (pointer: fine)';

const matches = (query: string): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia(query).matches;

/** Whether a media query matches, kept current as the screen changes. */
export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() => matches(query));
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const list = window.matchMedia(query);
    const update = () => setMatch(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);
  return match;
}
