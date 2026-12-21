/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      screens: {
        // The game page's full desktop layout: room for its big header, and a
        // mouse or trackpad. Width alone is not enough: a phone on its side, or
        // a foldable's inner screen, is wide but short. And a touch screen
        // needs the fill/mark toggle at any size, since it has no right-click.
        // Keep in step with ROOMY_MEDIA in src/hooks/useMediaQuery.ts.
        roomy: { raw: '(min-width: 640px) and (min-height: 700px) and (pointer: fine)' },
      },
    },
  },
  plugins: [],
};
